import { Kafka, Producer } from 'kafkajs'

import { config } from './env'

export const kafka = new Kafka({
  clientId: 'corsica-auth',
  brokers: [config.kafkaBroker],
})

export const producer: Producer = kafka.producer()

export async function connectKafka(): Promise<void> {
  await producer.connect()
}

export async function disconnectKafka(): Promise<void> {
  await producer.disconnect()
}
