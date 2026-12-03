Economy Module
Overview
The Economy module manages village-level economic activities and
facilities. It follows the project's layered structure, using
controllers, services, repository interfaces, TypeORM repositories,
DTOs, and entities.
API Endpoints
Base path: /api/v1
  Method                  Endpoint                                      Access
  GET                     /villages/{villageId}/economic-activities   Public

  POST                    /villages/{villageId}/economic-activities   Editor, Verifier, Admin

  PATCH                   /economic-activities/{id}                   Editor, Verifier, Admin

  DELETE                  /economic-activities/{id}                   Editor, Verifier, Admin

  GET                     /villages/{villageId}/facilities            Public

  POST                    /villages/{villageId}/facilities            Editor, Verifier, Admin

  PATCH                   /facilities/{id}                            Editor, Verifier, Admin
DELETE                  /facilities/{id}                            Editor, Verifier, Admin
Write operations require JWT authentication and role authorization.
Village and resource identifiers use UUIDs.
Implementation
- DTOs validate create, update, query, pagination, and response data.
- Controllers expose the REST endpoints and Swagger metadata.
- Services implement the module's business rules.
- Repository interfaces separate persistence contracts from service
  logic.
- TypeORM repositories handle database access.
- Create, update, and delete operations use write-transaction
  services.
- Audit records are written within the same transaction as the
  corresponding data change.
- Responses include the navigation links defined by the API response
  DTOs.
Verification
- Economy tests: 3 suites passed, 23 tests passed.
- Prettier check for src/modules/economy/**/*.ts: passed.
- Nest build: passed.
- OpenAPI export completed, and the Economy routes were present in
  docs/api/openapi.json.