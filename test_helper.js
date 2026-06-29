const http = require('http');

/**
 * Simulate HTTP request against an Express app without binding a fixed port.
 */
function testEndpoint(app, path, query = {}, options = {}) {
  return new Promise((resolve, reject) => {
    const server = http.createServer(app);

    server.listen(0, () => {
      const port = server.address().port;
      const queryString = Object.entries(query)
        .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
        .join('&');
      const fullPath = queryString ? `${path}?${queryString}` : path;

      const req = http.request(
        {
          hostname: 'localhost',
          port,
          path: fullPath,
          method: options.method || 'GET',
          headers: options.headers || {},
        },
        (res) => {
          let data = '';
          res.on('data', (chunk) => {
            data += chunk;
          });
          res.on('end', () => {
            server.close();
            try {
              resolve({
                status: res.statusCode,
                headers: res.headers,
                body: JSON.parse(data),
              });
            } catch {
              resolve({
                status: res.statusCode,
                headers: res.headers,
                body: data,
              });
            }
          });
        },
      );

      req.on('error', (err) => {
        server.close();
        reject(err);
      });
      req.end();
    });
  });
}

/** Mobile app built against V1 format: { name, email } */
function simulateMobileApp(apiResponse) {
  const userName = apiResponse.name;
  const userEmail = apiResponse.email;

  if (!userName || !userEmail) {
    return {
      crashed: true,
      error: `Cannot read property. name=${userName}, email=${userEmail}`,
      displayName: 'undefined',
      displayEmail: 'undefined',
    };
  }

  return {
    crashed: false,
    displayName: userName,
    displayEmail: userEmail,
  };
}

module.exports = { testEndpoint, simulateMobileApp };
