# SharePlate

SharePlate is a full-stack food redistribution platform that connects food donors with NGOs and volunteers.

## Features

- Role-based donor, NGO, volunteer, and admin dashboards
- JWT authentication and bcrypt password hashing
- Donation, reservation, pickup, notification, report, and analytics APIs
- MongoDB/Mongoose data models and atomic reservation protection
- Socket.IO notification support
- Leaflet dependencies and OpenStreetMap-ready coordinates
- Recharts platform analytics
- Responsive community-focused design with a custom food-share illustration pattern
- Donor portion estimator using a clearly disclosed 0.4 kg per portion assumption
- NGO food search, category filters, and expiry-priority labels

## Run locally

### Backend

```powers
cd backend
Copy-Item .env.example .env
npm install
npm run dev
```

Configure `MONGO_URI` for MongoDB. The application starts without MongoDB and reports a connection warning, but database features require MongoDB.

### Frontend

```powers
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## API overview

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET|POST /api/donations`
- `GET /api/donations/public`
- `GET /api/stats`
- `GET|PUT|DELETE /api/donations/:id`
- `GET|POST /api/reservations`
- `PUT /api/reservations/:id`
- `GET|POST /api/pickups`
- `PUT /api/pickups/:id`
- `GET /api/notifications`
- `PUT /api/notifications/:id/read`
- `GET /api/admin/dashboard`
- `GET /api/admin/users`
- `GET /api/admin/donations`
- `GET /api/admin/analytics`

Cloudinary credentials are optional in this local-first implementation. Image uploads are accepted and stored as base64 when no Cloudinary integration is configured. Add real Cloudinary configuration before production use.
