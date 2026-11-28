# Frontend architecture

## Design goals

- Keep the frontend independent from backend implementation details beyond the documented REST contract.
- Centralize HTTP configuration and bearer-token injection.
- Keep authentication and cart state shared across routes.
- Keep page components responsible for composing UI and calling feature APIs.
- Treat backend responses and authorization as authoritative.

## Runtime flow

```mermaid
flowchart TD
  Browser[React application] --> Router[React Router]
  Router --> Pages[Page components]
  Pages --> Auth[Auth context]
  Pages --> Cart[Cart context]
  Pages --> API[Axios API client]
  Auth --> Storage[Browser localStorage]
  Cart --> API
  API --> Interceptor[Bearer token interceptor]
  Interceptor --> Spring[ShopSphere Spring Boot REST API]
  Spring --> Security[Spring Security + JWT]
  Spring --> Services[Service layer]
  Services --> Database[(MySQL)]
  Services --> Cache[(Redis where configured)]
```

## State ownership

- `AuthContext`: JWT, lightweight user identity, login, registration, logout and admin UI flag.
- `CartContext`: server-backed cart snapshot, item count and cart mutations.
- Page-local state: filters, pagination, forms, order selection and transient loading state.
- `api/client.js`: base URL, JSON content type, authorization header and common error extraction.

## Authentication

The login endpoint returns a JWT token. The client stores it in localStorage and sends it on subsequent requests. Registration calls the register endpoint, then signs in with the same credentials. The UI does not replace backend authorization; protected API calls must still be authorized by Spring Security.

## Error handling

API errors are surfaced through Sonner toast notifications. A 401 clears local authentication storage. Form-level validation is also performed by the browser for required fields and basic input constraints; backend validation remains authoritative.

## Responsive layout

- Wide screens: full navigation, 4-column product grids, two-column checkout and product detail.
- Tablet: 2–3 column product grids and compressed navigation.
- Mobile: collapsible navigation, search row, 2-column catalogue, stacked checkout and detail layouts.

## Extension points

Add future features as dedicated API modules and pages rather than mixing unrelated request logic into shared contexts. Add automated tests around API payload mapping before extending DTO-dependent screens.
