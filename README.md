# PILLION

PILLION is a ride-sharing application with a React/Vite frontend, a Java 21/Spring Boot API, and PostgreSQL.

## Prerequisites

- Node.js and npm
- Java 21 and Maven (to run or test the backend outside Docker)
- Docker Compose (to run the backend and PostgreSQL together)


## Run locally

1. Install frontend dependencies:

   ```sh
   npm install
   ```

2. Start PostgreSQL and the backend:

   ```sh
   docker compose up --build -d
   ```

   Docker Compose reads the root `.env` file for its supported variables.

3. Start the frontend in a separate terminal:

   ```sh
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000).

To stop the backend and database, run:

```sh
docker compose down
```

To run the backend outside Docker, configure the backend environment variables in your shell and run:

```sh
mvn -f backend/pom.xml spring-boot:run
```

## Checks

```sh
npm run lint
npm run build
mvn -f backend/pom.xml test
```
