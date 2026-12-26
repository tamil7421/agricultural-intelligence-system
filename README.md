# 🌾 Web-Based Agricultural Intelligence System

An integrated agricultural platform designed to help farmers manage farming activities and enable administrators to monitor, manage, and analyze agricultural operations through a centralized dashboard.

<p align="center">
  <img src="docs/screenshots/farmer-dashboard.png" alt="Farmer Dashboard" width="90%">
</p>

<p align="center">
  <strong>Plan • Monitor • Manage • Optimize Your Farm</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Frontend-React-61DAFB?logo=react" alt="React">
  <img src="https://img.shields.io/badge/Build-Vite-646CFF?logo=vite" alt="Vite">
  <img src="https://img.shields.io/badge/Backend-Node.js-339933?logo=nodedotjs" alt="Node.js">
  <img src="https://img.shields.io/badge/Database-MongoDB-47A248?logo=mongodb" alt="MongoDB">
  <img src="https://img.shields.io/badge/Language-JavaScript-F7DF1E?logo=javascript" alt="JavaScript">
</p>

---

## 📌 Table of Contents

- [About the Project](#-about-the-project)
- [Objectives](#-objectives)
- [Key Features](#-key-features)
- [Dashboard Previews](#-dashboard-previews)
- [Technology Stack](#-technology-stack)
- [System Architecture](#-system-architecture)
- [Project Structure](#-project-structure)
- [Installation and Setup](#-installation-and-setup)
- [Environment Configuration](#-environment-configuration)
- [Running the Application](#-running-the-application)
- [Testing and Verification](#-testing-and-verification)
- [Security](#-security)
- [Future Enhancements](#-future-enhancements)
- [Contributing](#-contributing)
- [License](#-license)
- [Repository](#-repository)

---

## 🌱 About the Project

The **Web-Based Agricultural Intelligence System** is a web application developed to support agricultural activities through digital tools, intelligent recommendations, and centralized administration.

The platform provides separate interfaces for farmers and administrators.

Farmers can manage crop-related activities, access agricultural information, monitor weather updates, and organize farming operations.

Administrators can monitor platform activity, manage farmers and modules, analyze system usage, investigate incidents, and configure platform settings.

The system follows a full-stack architecture with a React frontend, Node.js and Express backend, and MongoDB database.

## 🎯 Objectives

- Digitize essential agricultural management activities.
- Provide farmers with centralized agricultural tools.
- Support crop and nutrient management.
- Improve access to weather and market information.
- Provide administrators with centralized monitoring.
- Analyze application usage and system activity.
- Maintain secure role-based access.
- Improve agricultural decision-making through digital solutions.

---

## 🚀 Key Features

### 👨‍🌾 Farmer Dashboard

- Centralized farmer dashboard.
- Crop and nutrient management.
- Disease detection module.
- Crop calendar and activity planner.
- Harvest and post-harvest management.
- Agricultural waste management.
- Weather updates.
- Government schemes information.
- Market and price insights.
- AI assistant.
- Smart reports.
- Farmer settings and preferences.

### 🛡️ Admin Dashboard

- Centralized admin control center.
- Farmer management.
- User monitoring.
- Farmer module management.
- Module activation and control.
- Usage and analytics dashboard.
- Issue monitoring and resolution.
- Reports and insights.
- System administration.
- System settings and configuration.
- Administrative activity monitoring.
- Security and audit monitoring.

### 📊 Analytics and Monitoring

- Platform usage metrics.
- Farmer activity monitoring.
- Module usage analysis.
- Issue tracking.
- System health information.
- Historical date-range filtering.
- CSV report exports.
- Administrative activity summaries.

### ⚙️ System Settings

- Platform configuration.
- Language preferences.
- Date and time format settings.
- Theme preferences.
- Notification settings.
- Analytics configuration.
- Issue escalation settings.
- Data retention configuration.
- Administrative audit logging.

---

## 🖥️ Dashboard Previews

### 1. Farmer Dashboard

The farmer dashboard provides access to agricultural modules, crop activities, weather information, and farm progress.

![Farmer Dashboard](docs/screenshots/farmer-dashboard.png)

### 2. Admin Dashboard

The admin dashboard provides centralized access to farmer management, module control, analytics, issue monitoring, and system administration.

![Admin Dashboard](docs/screenshots/admin-dashboard.png)

### More Dashboard Screenshots

Additional screenshots can be added as the project documentation grows.

---

## 🧰 Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, JavaScript, HTML, CSS |
| Frontend Build Tool | Vite |
| Backend | Node.js, Express.js |
| Database | MongoDB |
| ODM | Mongoose |
| Authentication | JWT |
| AI Integration | Google Gemini API |
| API Communication | REST APIs |
| Version Control | Git and GitHub |

---

## 🏗️ System Architecture

The application follows a client-server architecture.

```text
                 FARMERS / ADMINISTRATORS
                           |
                           v
                  REACT FRONTEND
                     (Vite)
                           |
                           v
                    REST API
                           |
                           v
                 NODE.JS + EXPRESS
                           |
             +-------------+-------------+
             |             |             |
             v             v             v
         AUTHENTICATION  BUSINESS     AI SERVICES
             |          LOGIC        (GEMINI)
             |             |
             +-------------+
                           |
                           v
                       MONGODB
```

### Architecture Components

- **Frontend:** Displays dashboards and provides interactive interfaces.
- **Backend:** Handles API requests, authentication, and business logic.
- **Database:** Stores application records and configuration data.
- **Authentication:** Controls access based on user roles.
- **AI Integration:** Connects supported application features with Google Gemini.

---

## 📁 Project Structure

```text
WEB-BASED-AGRICULTURAL-INTELLIGENCE-SYSTEM/
│
├── backend/
│   ├── config/
│   ├── constants/
│   ├── controllers/
│   ├── data/
│   ├── middleware/
│   ├── middlewares/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── services/
│   ├── uploads/
│   ├── utils/
│   ├── server.js
│   ├── package.json
│   └── .env
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── config/
│   │   ├── pages/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── package.json
│   └── vite.config.js
│
├── docs/
│   ├── phase-6-agricultural-waste-management/
│   └── screenshots/
│       ├── farmer-dashboard.png
│       └── admin-dashboard.png
│
├── scripts/
│   └── dev-runner.js
│
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

---

## 💻 Installation and Setup

### Prerequisites

Install the following before running the application:

- Node.js
- npm
- MongoDB
- Git

Check your installations:

```bash
node --version
npm --version
git --version
```

### 1. Clone the Repository

```bash
git clone https://github.com/tamil7421/agricultural-intelligence-system.git
```

### 2. Navigate to the Project

```bash
cd agricultural-intelligence-system
```

### 3. Install Root Dependencies

```bash
npm install
```

### 4. Install Backend Dependencies

```bash
cd backend
npm install
cd ..
```

### 5. Install Frontend Dependencies

```bash
cd frontend
npm install
cd ..
```

---

## 🔐 Environment Configuration

Create a `.env` file inside the `backend` directory.

Configure the following variables:

```env
PORT=5000

MONGO_URI=mongodb://127.0.0.1:27017/agricultural_intelligence_db

JWT_SECRET=your_secure_random_secret

GOOGLE_CLIENT_ID=your_google_oauth_client_id

GEMINI_API_KEY=your_gemini_api_key

PLANT_API_URL=https://crop.kindwise.com/api/v1/identification

PLANT_API_KEY=your_plant_identification_api_key
```

Configure the frontend environment in `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:5000
```

**Important:**

- Replace placeholder values with your own credentials.
- Never upload `.env` files to GitHub.
- Keep API keys and database credentials private.
- Use `.env.example` to document required variables without exposing secrets.

---

## ▶️ Running the Application

From the project root directory:

```bash
npm run dev
```

The development runner starts the backend and frontend services.

Default local addresses:

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://localhost:5000 |
| Backend API | http://localhost:5000 |

Open the frontend URL in your browser.

---

## 🧪 Testing and Verification

The project has undergone the following verification during development:

- Backend JavaScript syntax checks.
- Frontend ESLint checks for completed dashboard components.
- Vite production builds.
- API authentication and authorization checks.
- MongoDB persistence checks.
- API date-range validation.
- CSV escaping and formula-injection checks.
- Sensitive-field exclusion checks.

Live browser testing and responsive visual verification remain separate validation activities where not yet performed.

---

## 🔒 Security

Security measures include:

- JWT-based authentication.
- Role-based authorization.
- Protected administrative routes.
- Backend input validation.
- Restricted settings field updates.
- Administrative audit logging.
- Sensitive-field exclusion from dashboard responses.
- Environment-based secret configuration.

Never commit database credentials, private API keys, JWT secrets, or private user uploads.

---

## 🔮 Future Enhancements

Potential future improvements include:

- Advanced AI-based crop recommendations.
- Improved agricultural disease identification.
- Real-time weather and environmental monitoring.
- Enhanced agricultural market forecasting.
- Mobile-friendly farmer experience.
- Advanced GIS-based agricultural monitoring.
- Expanded multilingual support.
- Automated backup and recovery integration.
- Additional analytics and predictive reporting.

---

## 🤝 Contributing

Contributions and suggestions are welcome.

1. Fork this repository.
2. Create a feature branch.

```bash
git checkout -b feature/your-feature-name
```

3. Commit your changes.

```bash
git commit -m "Add: your feature description"
```

4. Push your branch.

```bash
git push origin feature/your-feature-name
```

5. Open a Pull Request.

---

## 📄 License

No open-source license has been selected for this repository yet.

Until a license is added, all rights remain with the project owner. Do not assume permission to reuse or redistribute the code.

---

## 🔗 Repository

**GitHub:**  
https://github.com/tamil7421/agricultural-intelligence-system

---

<p align="center">
  <strong>Web-Based Agricultural Intelligence System</strong>
  <br>
  Digital Tools for Smarter Agricultural Management 🌱
</p>