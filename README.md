# BugTrack – AI-Powered Bug Tracking and Workflow Automation System

An AI-powered bug management system built using **React, n8n, and Google Gemini** to automate bug reporting, intelligent triage, developer assignment, status tracking, and SLA escalation.

## Project Overview

BugTrack is a web-based bug tracking and workflow automation system designed to simplify software bug management.

It combines a React frontend with n8n automation workflows to manage the bug lifecycle. Google Gemini supports AI-powered bug triage and a manager chatbot, while Jira integration and email notifications improve issue tracking and communication.

## Key Features

### 1. Bug Reporting
- Submit bugs with title and description.
- Set severity and priority.
- Record reporter information.
- Automatically trigger the bug creation workflow.

### 2. AI-Powered Bug Triage
- Uses Google Gemini to analyze bug descriptions.
- Automatically suggests severity and priority.
- Generates a short bug summary.
- Validates AI-generated results before storing them.

### 3. Intelligent Developer Assignment
- Retrieves available developer information.
- Evaluates unfinished bug workloads.
- Assigns bugs based on the lowest unfinished workload.

### 4. Bug Lifecycle Management
- Tracks bugs through different statuses:
  - Open
  - In Progress
  - Resolved
  - Closed
- Maintains status-change history.

### 5. Jira Integration
- Automatically creates Jira issues for reported bugs.
- Connects bug tracking with Jira issue management.

### 6. Email Notifications
- Sends bug assignment notifications.
- Sends status-change notifications.
- Notifies the manager about SLA escalations.

### 7. SLA-Based Escalation
- Checks overdue bugs through scheduled automation.
- Applies severity-based SLA thresholds.
- Notifies the manager about overdue issues.
- Prevents repeated escalation of already-escalated bugs.

### 8. AI Manager Chatbot
- Uses Google Gemini and n8n AI Agent.
- Answers questions about bug statistics.
- Retrieves bugs based on Bug ID, title, developer, severity, or status.
- Provides read-only access to bug information.

### 9. Dashboard and Analytics
- Displays bug statistics.
- Tracks bugs by status and severity.
- Provides developer workload information.

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite, JavaScript |
| Workflow Automation | n8n |
| AI Integration | Google Gemini |
| Database | n8n Data Tables |
| Issue Tracking | Jira Cloud |
| Notifications | Gmail SMTP |
| Communication | REST APIs, Webhooks |

## System Architecture

```text
             React Frontend
                   |
                   v
             n8n Webhooks
                   |
        +----------+----------+
        |          |          |
        v          v          v
     Gemini    Data Tables   Jira
        |          |          |
        +----------+----------+
                   |
                   v
             Email Alerts
                   |
                   v
           Bug Management
```

## n8n Workflow Modules

The project includes workflows for:

- AI-powered bug creation
- Standard bug creation
- Retrieving bugs
- Updating bug status
- Bug statistics and lookup
- Manager AI chatbot
- SLA escalation
- SMTP email testing

## Project Structure

```text
BugTrack/
│
├── src/
│   └── React frontend source code
│
├── public/
│
├── n8n-workflows/
│   └── Exported n8n workflow JSON files
│
├── screenshots/
│   └── Project screenshots
│
├── package.json
├── package-lock.json
├── vite.config.js
├── .gitignore
└── README.md
```

## Screenshots

Project screenshots are available in the [`screenshots`](./screenshots) folder.

They demonstrate the dashboard, bug reporting, AI triage, manager chatbot, Jira integration, email notifications, and n8n workflows.

## Local Setup and Execution

### Prerequisites
- Node.js and npm
- n8n
- Google Gemini API credentials
- Jira Cloud account and credentials
- SMTP email configuration

### 1. Clone the repository

```bash
git clone https://github.com/sahanac2111-cloud/bugtrack.git
```

### 2. Navigate to the project folder

```bash
cd bugtrack
```

### 3. Install dependencies

```bash
npm install
```

### 4. Start the React application

```bash
npm run dev
```

The frontend runs at:

```text
http://localhost:5173
```

### 5. Configure n8n

- Start your local n8n instance.
- Open `http://localhost:5678`.
- Import the workflow JSON files from `n8n-workflows`.
- Configure the required Gemini, Jira, and SMTP credentials.
- Configure the webhook URLs used by the frontend.
- Activate the required workflows.

**Note:** This repository documents a local development setup. External integrations require valid credentials and configuration.

## Learning Outcomes

Through this project, I gained practical experience in:

- React frontend development.
- Workflow automation using n8n.
- AI integration using Google Gemini.
- REST API and webhook communication.
- Data management using n8n Data Tables.
- Third-party integration with Jira and SMTP.
- Building automated bug management workflows.

## Future Enhancements

- Role-based authentication and authorization.
- Cloud deployment.
- Advanced bug analytics.
- Enhanced AI-based bug classification.
- Improved workflow monitoring.

## Project Information

**Project Name:** BugTrack – AI-Powered Bug Tracking and Workflow Automation System

**Internship Organization:** ChainSys, Madurai

**Project Type:** Internship Project

**Development Approach:** React Frontend + n8n Workflow Automation

---

*Developed as part of my internship experience at ChainSys, Madurai.*
