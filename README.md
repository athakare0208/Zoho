# Employee & Project Management System (EPMS)

A single-page app built with HTML, CSS, and JavaScript. Data is stored in localStorage.

## Features

- Forms: Employees, Departments, Project Proposals (with team subform), Invoices, Leave Requests
- Validations per spec (email, numeric, unique names, dates, positive numbers, required subform)
- Role-based access: Admin, Manager, Employee
- Blueprint/Approval flow for project proposals (Submitted → Under Review → Approved/Rejected) with dual approval (Manager + Finance)
- Reports with filters and PDF generation for invoices
- Record template for invoices (HTML to PDF via html2pdf)
- Confirmation popup for leave submission
- Dashboard with KPIs and charts (Chart.js)
- Widget: Employee Leave Management with search and quick request

## Getting Started

1. Open `index.html` in a modern browser (Chrome/Edge).
2. Select a role and, if needed, a user from the header.
3. Use the navigation to access forms, lists, and reports.

## Notes

- Data persists in `localStorage`. Use DevTools Application tab to clear if needed.
- Email notifications are simulated (console). You can integrate EmailJS in `src/app.js` where indicated.
- ID sequences: Employees `ER0001+`, Invoices `INV001+` are auto-generated.

## Dependencies

- Chart.js (CDN)
- dayjs (CDN)
- html2pdf (CDN)

