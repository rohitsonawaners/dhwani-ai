export function getHealth(_req, res) {
  res.status(200).json({
    status: 'ok',
    service: 'Dhwani AI Backend',
    version: '2.0.0',
    mode: 'byok-stateless',
    database: 'none',
    timestamp: new Date().toISOString(),
  });
}
