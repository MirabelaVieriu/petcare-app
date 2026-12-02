import { randomUUID } from "node:crypto";

export class InstanceIdService {
    readonly id = randomUUID().slice(0, 8);
    readonly createdAt = new Date().toISOString();
}