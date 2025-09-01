# Leave Approval System

A Node.js backend application for managing employee leave requests with approval workflows.

## Features

- **Leave Request Management**
  - Create leave requests with start date, end date, and reason
  - View leave request details and status
  - Approve, partially approve, or reject leave requests
  - Track leave request history

- **Role-Based Access Control**
  - Employee and manager roles
  - Managers can view and process leave requests for their employees
  - Employees can only view their own leave requests

- **Email Notifications**
  - Notifications for leave request submission
  - Notifications for approval, partial approval, or rejection
  - Detailed information in email content

## Tech Stack

- **Node.js** - JavaScript runtime
- **Express** - Web framework
- **Redis** - Data storage and persistence
- **Nodemailer** - Email notifications
- **Jest** - Testing framework
- **Winston** - Logging

## Prerequisites

- Node.js (v14 or higher)
- Redis server (v6 or higher)
- SMTP server for email notifications

## Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/deaprog/Leave-approval-system.git
   cd leave-approval-system
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file based on the provided `.env.example`:
   ```bash
   cp .env.example .env
   ```

4. Update the `.env` file with your configuration:
   ```
   # Server
   PORT=3000
   NODE_ENV=development

   # Redis
   REDIS_HOST=localhost
   REDIS_PORT=6379
   REDIS_PASSWORD=
   REDIS_KEY_PREFIX=leave-approval:

   # SMTP
   SMTP_HOST=smtp.example.com
   SMTP_PORT=587
   SMTP_USER=user@example.com
   SMTP_PASS=yourpassword
   SMTP_FROM=noreply@example.com
   ```

## Running the Application

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm start
```

### Running Tests
```bash
npm test
```

## API Documentation

### Authentication

All API endpoints require authentication. For this implementation, authentication is simulated by including a user ID in the request header:

```
x-user-id: <user-id>
```

### API Endpoints

#### Leave Requests

##### Create Leave Request
- **URL**: `/api/leave-requests`
- **Method**: `POST`
- **Auth**: Employee
- **Request Body**:
  ```json
  {
    "startDate": "2023-10-01",
    "endDate": "2023-10-05",
    "reason": "Vacation"
  }
  ```
- **Response**: `201 Created`
  ```json
  {
    "success": true,
    "data": {
      "id": "leave123",
      "employeeId": "emp1",
      "startDate": "2023-10-01",
      "endDate": "2023-10-05",
      "reason": "Vacation",
      "status": "pending",
      "remarks": null,
      "approvedStartDate": null,
      "approvedEndDate": null,
      "createdAt": "2023-09-25T10:00:00.000Z",
      "updatedAt": "2023-09-25T10:00:00.000Z"
    }
  }
  ```

##### Get My Leave Requests
- **URL**: `/api/leave-requests/me`
- **Method**: `GET`
- **Auth**: Employee
- **Response**: `200 OK`
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "leave123",
        "employeeId": "emp1",
        "startDate": "2023-10-01",
        "endDate": "2023-10-05",
        "reason": "Vacation",
        "status": "pending",
        "remarks": null,
        "approvedStartDate": null,
        "approvedEndDate": null,
        "createdAt": "2023-09-25T10:00:00.000Z",
        "updatedAt": "2023-09-25T10:00:00.000Z"
      }
    ]
  }
  ```

##### Get Leave Request by ID
- **URL**: `/api/leave-requests/:id`
- **Method**: `GET`
- **Auth**: Employee (own requests) or Manager (employee's requests)
- **Response**: `200 OK`
  ```json
  {
    "success": true,
    "data": {
      "id": "leave123",
      "employeeId": "emp1",
      "startDate": "2023-10-01",
      "endDate": "2023-10-05",
      "reason": "Vacation",
      "status": "pending",
      "remarks": null,
      "approvedStartDate": null,
      "approvedEndDate": null,
      "createdAt": "2023-09-25T10:00:00.000Z",
      "updatedAt": "2023-09-25T10:00:00.000Z"
    }
  }
  ```

##### Get Pending Leave Requests (Manager)
- **URL**: `/api/leave-requests/pending`
- **Method**: `GET`
- **Auth**: Manager only
- **Response**: `200 OK`
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "leave123",
        "employeeId": "emp1",
        "startDate": "2023-10-01",
        "endDate": "2023-10-05",
        "reason": "Vacation",
        "status": "pending",
        "remarks": null,
        "approvedStartDate": null,
        "approvedEndDate": null,
        "createdAt": "2023-09-25T10:00:00.000Z",
        "updatedAt": "2023-09-25T10:00:00.000Z"
      }
    ]
  }
  ```

##### Approve Leave Request
- **URL**: `/api/leave-requests/:id/approve`
- **Method**: `PUT`
- **Auth**: Manager only
- **Request Body**:
  ```json
  {
    "remarks": "Approved by manager"
  }
  ```
- **Response**: `200 OK`
  ```json
  {
    "success": true,
    "data": {
      "id": "leave123",
      "employeeId": "emp1",
      "startDate": "2023-10-01",
      "endDate": "2023-10-05",
      "reason": "Vacation",
      "status": "approved",
      "remarks": "Approved by manager",
      "approvedStartDate": null,
      "approvedEndDate": null,
      "createdAt": "2023-09-25T10:00:00.000Z",
      "updatedAt": "2023-09-25T11:00:00.000Z"
    }
  }
  ```

##### Partially Approve Leave Request
- **URL**: `/api/leave-requests/:id/partially-approve`
- **Method**: `PUT`
- **Auth**: Manager only
- **Request Body**:
  ```json
  {
    "approvedStartDate": "2023-10-01",
    "approvedEndDate": "2023-10-03",
    "remarks": "Approved for 3 days only"
  }
  ```
- **Response**: `200 OK`
  ```json
  {
    "success": true,
    "data": {
      "id": "leave123",
      "employeeId": "emp1",
      "startDate": "2023-10-01",
      "endDate": "2023-10-05",
      "reason": "Vacation",
      "status": "partially_approved",
      "remarks": "Approved for 3 days only",
      "approvedStartDate": "2023-10-01",
      "approvedEndDate": "2023-10-03",
      "createdAt": "2023-09-25T10:00:00.000Z",
      "updatedAt": "2023-09-25T11:00:00.000Z"
    }
  }
  ```

##### Reject Leave Request
- **URL**: `/api/leave-requests/:id/reject`
- **Method**: `PUT`
- **Auth**: Manager only
- **Request Body**:
  ```json
  {
    "remarks": "Rejected due to workload"
  }
  ```
- **Response**: `200 OK`
  ```json
  {
    "success": true,
    "data": {
      "id": "leave123",
      "employeeId": "emp1",
      "startDate": "2023-10-01",
      "endDate": "2023-10-05",
      "reason": "Vacation",
      "status": "rejected",
      "remarks": "Rejected due to workload",
      "approvedStartDate": null,
      "approvedEndDate": null,
      "createdAt": "2023-09-25T10:00:00.000Z",
      "updatedAt": "2023-09-25T11:00:00.000Z"
    }
  }
  ```
