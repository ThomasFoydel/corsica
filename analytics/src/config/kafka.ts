import { Kafka } from 'kafkajs'

import { config } from './env'

export const kafka = new Kafka({
  clientId: 'corsica-analytics',
  brokers: [config.kafkaBroker],
})

export const consumer = kafka.consumer({
  groupId: 'corsica-analytics',
})
