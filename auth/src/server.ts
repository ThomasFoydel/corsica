import app from './app'
import { config } from './config/env'

app.listen(config.port, () => {
  console.log(`Corsica Auth listening on port ${config.port}`)
})
