# Team Availability Tracker

A modern, responsive web application for tracking team member availability in real time. Built with **Python Flask**, **SQLite**, and vanilla **HTML, CSS, and JavaScript**, it provides an intuitive dashboard with green/grey status cards, smooth animated toggles, live availability counters, and persistent database storage.

## Features

- **Real-Time Availability Dashboard**: Displays total available members, unavailable count, and overall team capacity percentage at the top of the page.
- **Visual Status Cards**:
  - **Green Cards** for **Available** team members.
  - **Grey Cards** for **Not Available** team members.
- **Persistent SQLite Storage**: Automatically initializes a SQLite database (`team.db`) with a `members` table and seeds 8 sample team members on first startup.
- **Server-Confirmed Toggle Updates**:
  - Sends a `PATCH /members/<id>` request when a toggle switch is clicked.
  - Updates card styling and the available count **only after** the backend confirms success.
  - Automatically reverts the toggle to its previous state and displays a clear error banner if the request fails.
  - Prevents duplicate simultaneous requests for the same member while an update is in progress.
- **Search & Filtering**: Filter cards by `All`, `Available`, or `Not Available`, or search by member name or role.
- **Responsive Design**: Adapts smoothly across desktop (4-column / 3-column), tablet (2-column), and mobile (1-column) layouts.

## Technology Stack

- **Frontend**: HTML5, CSS3 (Grid, Flexbox, CSS Custom Properties, Smooth Transitions), Vanilla JavaScript (`fetch` API)
- **Backend**: Python 3, Flask
- **Database**: SQLite (`sqlite3`)

## Project Structure

```text
Team Availability Tracker/
├── app.py                  # Flask server, SQLite initialization, and REST API endpoints
├── requirements.txt        # Python dependencies
├── README.md               # Project documentation
├── templates/
│   └── index.html          # Main dashboard HTML template
└── static/
    ├── style.css           # Responsive dashboard styles and toggle animations
    └── script.js           # Client-side state management, PATCH requests, and error handling
```

## Installation and Setup

### Prerequisites

- Python 3.10 or higher
- `pip` (Python package manager)

### Setup Steps

1. **Navigate to the project directory**:
   ```bash
   cd "Team Availability Tracker"
   ```

2. **Create and activate a virtual environment**:
   - **Windows (PowerShell)**:
     ```powershell
     python -m venv .venv
     .\.venv\Scripts\Activate.ps1
     ```
   - **macOS / Linux**:
     ```bash
     python3 -m venv .venv
     source .venv/bin/activate
     ```

3. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

## How to Run Locally

1. Start the Flask development server:
   ```bash
   python app.py
   ```
   On first run, `app.py` automatically creates `team.db`, initializes the `members` table, and inserts 8 sample team members.

2. Open your browser and visit:
   ```text
   http://127.0.0.1:5000
   ```

3. *(Optional)* To run on a custom port or enable Flask debug mode:
   ```powershell
   $env:PORT = "8000"
   $env:FLASK_DEBUG = "1"
   python app.py
   ```

## API Endpoints

### `GET /`
Serves the Team Availability Tracker dashboard (`templates/index.html`).

### `GET /members`
Returns all team members and summary counts ordered by `id`.

- **Response (`200 OK`)**:
  ```json
  {
    "members": [
      {
        "id": 1,
        "name": "Maya Lin",
        "role": "Engineering Manager",
        "available": true
      },
      {
        "id": 4,
        "name": "Marcus Vance",
        "role": "Product Designer",
        "available": false
      }
    ],
    "available_count": 5,
    "total_count": 8
  }
  ```

### `PATCH /members/<id>`
Updates the availability of a specific team member in SQLite.

- **Request Body (`application/json`)**:
  ```json
  {
    "available": false
  }
  ```
  *(Accepts boolean `true`/`false` or integer `1`/`0`.)*

- **Success Response (`200 OK`)**:
  ```json
  {
    "member": {
      "id": 1,
      "name": "Maya Lin",
      "role": "Engineering Manager",
      "available": false
    },
    "available_count": 4
  }
  ```

- **Error Responses**:
  - `400 Bad Request`: Missing or invalid `available` value.
  - `404 Not Found`: No member exists with the specified `<id>`.
  - `500 Internal Server Error`: Database error while updating the record.

## Screenshots

### Desktop View
- **Multi-column responsive grid** (4 columns on wide screens, 3 columns on standard laptops) displaying the top navigation bar, availability KPI cards, filter/search toolbar, and green/grey profile cards.
- *(Add screenshot here: `docs/desktop-view.png`)*

### Mobile View
- **Single-column stacked layout** (`<= 600px`) with full-width summary cards, full-width filter tabs and search input, and touch-friendly availability toggle switches.
- *(Add screenshot here: `docs/mobile-view.png`)*
