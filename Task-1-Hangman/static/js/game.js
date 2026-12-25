const keyboard = document.getElementById("keyboard");
const wordDisplay = document.getElementById("word");
const messageBox = document.getElementById("message");
const remainingDisplay = document.getElementById("remaining");
const guessCount = document.getElementById("guess-count");
const progressText = document.getElementById("progress-text");
const progressBar = document.getElementById("progress-bar");
const newGameButton = document.getElementById("new-game");
const clearButton = document.getElementById("clear-focus");

let game = null;
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function createKeyboard() {
    keyboard.innerHTML = "";
    for (const letter of alphabet) {
        const button = document.createElement("button");
        button.className = "key";
        button.type = "button";
        button.textContent = letter;
        button.dataset.letter = letter;
        button.setAttribute("aria-label", `Guess ${letter}`);
        button.addEventListener("click", () => makeGuess(letter));
        keyboard.appendChild(button);
    }
}

function updateGame(data) {
    game = data;

    wordDisplay.innerHTML = "";
    data.masked.forEach(letter => {
        const cell = document.createElement("span");
        cell.className = "word-letter";
        cell.textContent = letter || "_";
        wordDisplay.appendChild(cell);
    });

    remainingDisplay.textContent = data.remaining;
    guessCount.textContent = `${data.guessed.length} / 26 USED`;

    const progress = Math.round(
        (data.masked.filter(Boolean).length / data.masked.length) * 100
    );
    progressText.textContent = `${progress}%`;
    progressBar.style.width = `${progress}%`;

    document.querySelectorAll(".key").forEach(button => {
        const letter = button.dataset.letter;
        const used = data.guessed.includes(letter);
        button.disabled = used || data.status !== "playing";
        button.classList.toggle("correct", used && data.masked.includes(letter));
        button.classList.toggle("wrong", used && !data.masked.includes(letter));
    });

    document.querySelectorAll(".hang-part").forEach(part => {
        const number = Number(part.dataset.part);
        part.classList.toggle("visible", number <= data.wrong);
    });

    messageBox.textContent = data.message || "Choose your next letter!";
    messageBox.className = "message-box";

    if (data.status === "won") {
        messageBox.classList.add("success");
        document.getElementById("word-hint").textContent = "You solved the challenge!";
    } else if (data.status === "lost") {
        messageBox.classList.add("error");
        document.getElementById("word-hint").textContent = `The hidden word was ${data.word}.`;
    } else {
        document.getElementById("word-hint").textContent =
            "Choose a letter to reveal the word.";
    }
}

async function makeGuess(letter) {
    if (!game || game.status !== "playing") return;

    try {
        const response = await fetch("/guess", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ letter })
        });

        const data = await response.json();
        updateGame(data);
    } catch (error) {
        messageBox.textContent = "Connection error. Please try again.";
        messageBox.className = "message-box error";
    }
}

async function startNewGame() {
    try {
        const response = await fetch("/new-game", { method: "POST" });
        const data = await response.json();
        updateGame(data);
        document.getElementById("word-hint").textContent =
            "Choose a letter to reveal the word.";
    } catch (error) {
        messageBox.textContent = "Could not start a new game. Refresh the page.";
        messageBox.className = "message-box error";
    }
}

document.addEventListener("keydown", event => {
    if (/^[a-zA-Z]$/.test(event.key) && !event.ctrlKey && !event.metaKey && !event.altKey) {
        makeGuess(event.key.toUpperCase());
    }
});

newGameButton.addEventListener("click", startNewGame);

clearButton.addEventListener("click", () => {
    document.activeElement.blur();
});

createKeyboard();
updateGame(window.initialGame || {
    masked: [], guessed: [], wrong: 0, remaining: 6,
    status: "playing", message: "Make your first guess!"
});
