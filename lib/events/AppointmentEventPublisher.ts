import "server-only";
import { randomUUID } from "node:crypto";
import { Kafka, type Producer } from "kafkajs";
import type { Logger } from "winston";

export type AppointmentEventType =
    | "appointment.created"
    | "appointment.updated"
    | "appointment.deleted";

export interface AppointmentEvent {
    eventId: string;
    schemaVersion: 1;
    eventType: AppointmentEventType;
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
}

type Deps = { logger: Logger };

export class AppointmentEventPublisher {
    private readonly log: Logger;
    private producer: Producer | null = null;
    private connecting: Promise<Producer> | null = null;

    constructor({ logger }: Deps) {
        this.log = logger.child({ service: "AppointmentEventPublisher" });
    }

    async publish(
        eventType: AppointmentEventType,
        appointment: AppointmentEvent["appointment"]
    ): Promise<void> {
        const producer = await this.getProducer();
        const event: AppointmentEvent = {
            eventId: randomUUID(),
            schemaVersion: 1,
            eventType,
            occurredAt: new Date().toISOString(),
            appointment,
        };

        await producer.send({
            topic: process.env.KAFKA_APPOINTMENT_TOPIC ?? "petcare.appointment-events",
            acks: -1,
            messages: [{ key: String(appointment.id), value: JSON.stringify(event) }],
        });

        this.log.info("Appointment event published", {
            eventType,
            eventId: event.eventId,
            appointmentId: appointment.id,
        });
    }

    private async getProducer(): Promise<Producer> {
        if (this.producer) return this.producer;
        if (this.connecting) return this.connecting;

        const brokers = (process.env.KAFKA_BROKERS ?? "localhost:9092")
            .split(",")
            .map((broker) => broker.trim())
            .filter(Boolean);
        if (brokers.length === 0) {
            throw new Error("KAFKA_BROKERS must contain at least one broker address.");
        }

        const kafka = new Kafka({
            clientId: "petcare-app",
            brokers,
            connectionTimeout: 3000,
            requestTimeout: 5000,
            retry: { retries: 1, initialRetryTime: 250, maxRetryTime: 1000 },
        });
        const producer = kafka.producer({ idempotent: true });

        this.connecting = producer.connect()
            .then(() => {
                this.producer = producer;
                return producer;
            })
            .catch((error: unknown) => {
                this.connecting = null;
                throw error;
            });

        return this.connecting;
    }
}
