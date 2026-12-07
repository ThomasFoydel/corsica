import { healthRepository } from './health.repository'

export const healthService = {
  checkApi() {
    return {
      status: 'healthy',
      service: 'corsica-auth',
    }
  },

  async checkDatabase() {
    try {
      await healthRepository.checkDatabase()

      return {
        status: 'healthy',
        service: 'corsica-auth',
        dependency: 'postgres',
      }
    } catch (err) {
      return {
        status: 'unhealthy',
        service: 'corsica-auth',
        dependency: 'postgres',
      }
    }
  },
}
