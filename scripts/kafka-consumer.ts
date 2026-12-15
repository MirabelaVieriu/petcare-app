import "dotenv/config";
import { Prisma } from "@prisma/client";
import { Kafka } from "kafkajs";
import { prisma } from "../lib/prisma";
import { serviceLabel } from "../lib/models/Appoinmentviewmodel";

type AppointmentEvent = {
    eventId: string;
    schemaVersion: 1;
    eventType: "appointment.created" | "appointment.updated" | "appointment.deleted";
    occurredAt: string;
    appointment: {
        id: number;
        clientId: number;
        petId: number | null;
        vetId: number | null;
        service: string;
        date: string;
        deletionMode?: "soft" | "hard";
    };
};

function parseEvent(value: string): AppointmentEvent {
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== "object") {
        throw new Error("Kafka message must contain a JSON object.");
    }

    const event = parsed as Partial<AppointmentEvent>;
    const appointment = event.appointment;
    const validType =
        event.eventType === "appointment.created" ||
        event.eventType === "appointment.updated" ||
        event.eventType === "appointment.deleted";

    if (
        typeof event.eventId !== "string" ||
        event.schemaVersion !== 1 ||
        !validType ||
        !appointment ||
        !Number.isInteger(appointment.id) ||
        !Number.isInteger(appointment.clientId) ||
        !(appointment.petId === null || Number.isInteger(appointment.petId)) ||
        !(appointment.vetId === null || Number.isInteger(appointment.vetId)) ||
        typeof appointment.service !== "string" ||
        typeof appointment.date !== "string" ||
        Number.isNaN(Date.parse(appointment.date))
    ) {
        throw new Error("Kafka message has an invalid appointment event shape.");
    }

    return event as AppointmentEvent;
}

function notificationContent(event: AppointmentEvent) {
    const type = event.eventType;
    const verb = type === "appointment.created"
        ? "a fost creată"
        : type === "appointment.updated"
            ? "a fost modificată"
            : "a fost ștearsă";
    const title = type === "appointment.created"
        ? "Programare nouă"
        : type === "appointment.updated"
            ? "Programare modificată"
            : "Programare ștearsă";
    const date = new Date(event.appointment.date).toLocaleString("ro-RO", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Europe/Bucharest",
    });

    return {
        title,
        message: `Programarea pentru ${serviceLabel(event.appointment.service)} din ${date} ${verb}.`,
    };
}

async function main() {
    const brokers = (process.env.KAFKA_BROKERS ?? "localhost:9092")
        .split(",")
        .map((broker) => broker.trim())
        .filter(Boolean);
    if (brokers.length === 0) {
        throw new Error("KAFKA_BROKERS must contain at least one broker address.");
    }

    const topic = process.env.KAFKA_APPOINTMENT_TOPIC ?? "petcare.appointment-events";
    const kafka = new Kafka({ clientId: "petcare-notifications", brokers });
    const consumer = kafka.consumer({
        groupId: process.env.KAFKA_NOTIFICATION_GROUP_ID ?? "petcare-notifications",
    });

    let connected = false;
    let stopRequested!: () => void;
    const stopped = new Promise<void>((resolve) => {
        stopRequested = resolve;
    });
    const onSignal = () => stopRequested();
    process.once("SIGINT", onSignal);
    process.once("SIGTERM", onSignal);

    try {
        await consumer.connect();
        connected = true;
        await consumer.subscribe({ topic, fromBeginning: true });

        await consumer.run({
            eachMessage: async ({ topic: messageTopic, partition, message }) => {
                if (!message.value) {
                    throw new Error(`Empty Kafka message at ${messageTopic}[${partition}].`);
                }

                const event = parseEvent(message.value.toString("utf8"));
                const content = notificationContent(event);

                try {
                    await prisma.notification.create({
                        data: {
                            userId: event.appointment.clientId,
                            eventId: event.eventId,
                            appointmentId: event.appointment.id,
                            ...content,
                        },
                    });
                    console.info("Appointment notification created", {
                        eventId: event.eventId,
                        userId: event.appointment.clientId,
                        appointmentId: event.appointment.id,
                    });
                } catch (error) {
                    if (
                        error instanceof Prisma.PrismaClientKnownRequestError &&
                        error.code === "P2002"
                    ) {
                        console.info("Duplicate appointment event ignored", {
                            eventId: event.eventId,
                        });
                        return;
                    }

                    console.error("Could not persist appointment notification", {
                        eventId: event.eventId,
                        error: error instanceof Error ? error.message : String(error),
                    });
                    throw error;
                }
            },
        });

        console.info("Kafka notification consumer is running", { brokers, topic });
        await stopped;
    } finally {
        process.removeListener("SIGINT", onSignal);
        process.removeListener("SIGTERM", onSignal);
        try {
            if (connected) {
                try {
                    await consumer.stop();
                } finally {
                    await consumer.disconnect();
                }
            }
        } finally {
            await prisma.$disconnect();
        }
    }
}

main().catch((error: unknown) => {
    console.error("Kafka notification consumer stopped with an error", {
        error: error instanceof Error ? error.message : String(error),
    });
    process.exitCode = 1;
});
