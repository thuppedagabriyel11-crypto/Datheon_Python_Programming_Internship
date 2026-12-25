import os
import random
from flask import Flask, render_template, request, jsonify, session

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", "hangman-local-development-key")

WORDS = [
    "PYTHON", "DEVELOPER", "COMPUTER", "ALGORITHM",
    "DATABASE", "JAVASCRIPT", "PROGRAMMING", "NETWORK",
    "FUNCTION", "VARIABLE", "SOFTWARE", "ENGINEERING"
]
MAX_WRONG = 6


def initialize_stats():
    session.setdefault("games", 0)
    session.setdefault("wins", 0)
    session.setdefault("losses", 0)


def new_game():
    initialize_stats()
    session["word"] = random.choice(WORDS)
    session["guessed"] = []
    session["wrong"] = 0
    session["status"] = "playing"
    session["games"] += 1


def game_data(message=""):
    word = session["word"]
    guessed = session["guessed"]
    wrong = session["wrong"]
    status = session["status"]

    return {
        "word": word if status == "lost" else None,
        "masked": [
            letter if letter in guessed or status == "lost" else ""
            for letter in word
        ],
        "guessed": guessed,
        "wrong": wrong,
        "max_wrong": MAX_WRONG,
        "remaining": MAX_WRONG - wrong,
        "status": status,
        "message": message
    }


@app.context_processor
def navigation_data():
    return {"current_page": request.endpoint}


@app.route("/")
def home():
    if "word" not in session:
        new_game()
    return render_template("index.html", game=game_data())


@app.route("/how-to-play")
def how_to_play():
    return render_template("how_to_play.html")


@app.route("/stats")
def stats():
    initialize_stats()
    games = session["games"]
    wins = session["wins"]
    losses = session["losses"]
    rate = round((wins / games) * 100) if games else 0
    return render_template(
        "stats.html",
        games=games,
        wins=wins,
        losses=losses,
        rate=rate
    )


@app.route("/about")
def about():
    return render_template("about.html")


@app.route("/new-game", methods=["POST"])
def restart():
    new_game()
    return jsonify(game_data("A new word is ready. Good luck!"))


@app.route("/guess", methods=["POST"])
def guess():
    if "word" not in session:
        new_game()

    if session["status"] != "playing":
        return jsonify(game_data("This game is over. Start a new game!")), 400

    data = request.get_json(silent=True) or {}
    letter = str(data.get("letter", "")).strip().upper()

    if len(letter) != 1 or not letter.isalpha() or not letter.isascii():
        return jsonify(game_data("Please enter one English letter.")), 400

    if letter in session["guessed"]:
        return jsonify(game_data(f"You already guessed {letter}.")), 400

    session["guessed"].append(letter)

    if letter not in session["word"]:
        session["wrong"] += 1
        message = f"{letter} is not in the word."
    else:
        message = f"Good guess! {letter} is correct."

    if all(char in session["guessed"] for char in session["word"]):
        session["status"] = "won"
        session["wins"] += 1
        message = "Excellent! You guessed the word!"
    elif session["wrong"] >= MAX_WRONG:
        session["status"] = "lost"
        session["losses"] += 1
        message = f"Game over! The word was {session['word']}."

    return jsonify(game_data(message))


if __name__ == "__main__":
    app.run(debug=True)
