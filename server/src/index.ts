import express from 'express'

const app = express()

app.get('/api/health', (request, response) => {
  response.json({ ok: true })
})

const port = Number(process.env.PORT || 3001)

app.listen(port, () => {
  console.info(`API listening on http://localhost:${port}/api/health`)
})
