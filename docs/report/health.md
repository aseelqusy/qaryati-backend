Health Module
Overview
The Health module provides endpoints for checking whether the
application is running and whether its required dependencies are ready.
Endpoints
  Method                  Endpoint                Purpose
  GET                     /health/live          Confirms that the
application process is
running.
GET                     /health/ready         Checks whether required
dependencies, including
the database and Redis,
are ready.
Operational Use
- Use /health/live for the application's liveness check.
- Use /health/ready before routing traffic to the application.
- Docker health checks can use the readiness endpoint to determine
  whether the application container is ready.
Verification
During Docker-based testing, requests to /health/ready returned HTTP
200.
Scope
This document covers application liveness and readiness checks. It does
not cover deployment monitoring, CI configuration, or the shared Docker
setup.