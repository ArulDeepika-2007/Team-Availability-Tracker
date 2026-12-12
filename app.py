import os
import sqlite3
from typing import Any

from flask import Flask, g, jsonify, render_template, request

BASE_DIR = os.path.abspath(os.path.dirname(__file__))
DEFAULT_DB_PATH = os.path.join(BASE_DIR, "team.db")

SAMPLE_MEMBERS: list[tuple[str, str, int]] = [
    ("Maya Lin", "Engineering Manager", 1),
    ("Liam O'Connor", "Senior Backend Engineer", 1),
    ("Priya Patel", "Frontend Architect", 1),
    ("Marcus Vance", "Product Designer", 0),
    ("Sofia Rodriguez", "DevOps & SRE Lead", 1),
    ("Ethan Kim", "QA Automation Engineer", 0),
    ("Aria Chen", "Data & ML Engineer", 1),
    ("Noah Brooks", "Technical Product Manager", 0),
]


def get_db(app: Flask) -> sqlite3.Connection:
    """Return a request-scoped SQLite connection configured with Row factory."""
    if "db" not in g:
        g.db = sqlite3.connect(app.config["DATABASE"])
        g.db.row_factory = sqlite3.Row
    return g.db


def init_db(app: Flask) -> None:
    """Create the members table if missing and seed 8 sample members on first init."""
    db_path = app.config["DATABASE"]
    db_dir = os.path.dirname(db_path)
    if db_dir:
        os.makedirs(db_dir, exist_ok=True)

    conn = sqlite3.connect(db_path)
    try:
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS members (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                role TEXT NOT NULL,
                available INTEGER NOT NULL DEFAULT 1 CHECK (available IN (0, 1))
            )
            """
        )
        count = cursor.execute("SELECT COUNT(*) FROM members").fetchone()[0]
        if count == 0:
            cursor.executemany(
                "INSERT INTO members (name, role, available) VALUES (?, ?, ?)",
                SAMPLE_MEMBERS,
            )
        conn.commit()
    finally:
        conn.close()


def serialize_member(row: sqlite3.Row) -> dict[str, Any]:
    """Convert a SQLite member row into a JSON-serializable dictionary."""
    return {
        "id": row["id"],
        "name": row["name"],
        "role": row["role"],
        "available": bool(row["available"]),
    }


def parse_available_value(value: Any) -> int | None:
    """Validate an availability value and normalize it to 0 or 1."""
    if isinstance(value, bool):
        return 1 if value else 0
    if isinstance(value, int) and value in (0, 1):
        return value
    return None


def create_app(test_config: dict[str, Any] | None = None) -> Flask:
    """Application factory for the Team Availability Tracker."""
    app = Flask(__name__)
    app.config.from_mapping(
        DATABASE=os.environ.get("TEAM_TRACKER_DB", DEFAULT_DB_PATH),
    )
    if test_config:
        app.config.update(test_config)

    init_db(app)

    @app.teardown_appcontext
    def close_db(exception: BaseException | None = None) -> None:
        db = g.pop("db", None)
        if db is not None:
            db.close()

    @app.route("/")
    def index():
        return render_template("index.html")

    @app.route("/members", methods=["GET"])
    def get_members():
        try:
            db = get_db(app)
            rows = db.execute(
                "SELECT id, name, role, available FROM members ORDER BY id ASC"
            ).fetchall()
            members = [serialize_member(row) for row in rows]
            available_count = sum(1 for member in members if member["available"])
            return (
                jsonify(
                    {
                        "members": members,
                        "available_count": available_count,
                        "total_count": len(members),
                    }
                ),
                200,
            )
        except sqlite3.Error:
            return jsonify({"error": "Failed to fetch team members."}), 500

    @app.route("/members/<int:member_id>", methods=["PATCH"])
    def update_member(member_id: int):
        payload = request.get_json(silent=True)
        if not isinstance(payload, dict) or "available" not in payload:
            return (
                jsonify({"error": "Request body must be JSON with an 'available' field."}),
                400,
            )

        normalized_available = parse_available_value(payload["available"])
        if normalized_available is None:
            return (
                jsonify({"error": "Field 'available' must be a boolean or 0/1."}),
                400,
            )

        try:
            db = get_db(app)
            existing = db.execute(
                "SELECT id, name, role, available FROM members WHERE id = ?",
                (member_id,),
            ).fetchone()
            if existing is None:
                return jsonify({"error": f"Member with id {member_id} not found."}), 404

            db.execute(
                "UPDATE members SET available = ? WHERE id = ?",
                (normalized_available, member_id),
            )
            db.commit()

            updated = db.execute(
                "SELECT id, name, role, available FROM members WHERE id = ?",
                (member_id,),
            ).fetchone()
            available_count = db.execute(
                "SELECT COUNT(*) FROM members WHERE available = 1"
            ).fetchone()[0]

            return (
                jsonify(
                    {
                        "member": serialize_member(updated),
                        "available_count": available_count,
                    }
                ),
                200,
            )
        except sqlite3.Error:
            return jsonify({"error": "Database error while updating member."}), 500

    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    debug = os.environ.get("FLASK_DEBUG", "0") == "1"
    app.run(host="127.0.0.1", port=port, debug=debug)
