# ECOLE Management System

A comprehensive school teacher and student registration management system developed for **Al-Qimam School**.

## Features

- **Teacher Management**: System for enrolling and managing teacher profiles.
- **Student Registration**: Automated registration flow for students with academic level sorting.
- **Admin Dashboard**: Secure administrative interface to approve or reject applications.
- **Branch Selection**: Integrated branch selection for different school locations (Birtouta, Khraissia).
- **Backend**: Node.js/Express with MySQL persistence.

## Technologies Used

- **Frontend**: HTML5, CSS3 (Vanilla), JavaScript
- **Backend**: Node.js, Express, MySQL
- **Security**: JWT for admin authentication
- **Environment**: Dotenv for configuration management

## Getting Started

1. Clone the repository:
   ```bash
   git clone https://github.com/Sarahzmr5/ECOLE-Management-System.git
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up your environment:
   Create a `.env` file with your database credentials (using the provided template if available).
4. Run the server:
   ```bash
   npm start
   ```

## Development

The project includes several utility scripts for development:
- `tmp/populate_teachers.js`: For seeding the database with teacher data.
- `tmp/update_teachers.js`: For bulk profile updates.
- `tmp/append_export.js`: For exporting data.

---
Developed as part of the Al-Qimam School Digitalization Project.
