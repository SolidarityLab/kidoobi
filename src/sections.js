// Начална матрица 4×4: ред = носител, колона = проявление, и двете в реда Алеа, Агон, Илинкс, Мимикрия.
// Залогът е операция, а не клетка: Алеа → Илинкс е Spinner (Twister, колело с предизвикателства).
export const SECTIONS = [
  ["dice", "Dice", "dices", ["backgammon", "yacht"]], ["cards", "Cards", "spade", ["solitaire", "plo"]], ["spinner", "Spinner", "circle-arrow-out-up-right"], ["board", "Board", "map-pinned", ["ludo", "fourinrow"]],
  ["quiz", "Quiz", "lightbulb", ["trivia", "capitals"]], ["logic", "Logic", "circle-dot", ["puzzles", "go", "tictactoe"]], ["target", "Target", "crosshair", ["aim", "whack"]], ["blocks", "Blocks", "toy-brick", ["blockpuzzle", "2048"]],
  ["party", "Party", "balloon", ["charades", "sketch"]], ["sport", "Sport", "volleyball", ["pong", "penalty"]], ["racing", "Racing", "rocket", ["racer", "dragrace"]], ["arcade", "Arcade", "joystick", ["snake", "bricks"]],
  ["roles", "Roles", "drama", ["werewolf", "oddone"]], ["pieces", "Pieces", "chess-king", ["chess", "chesspuzzles"]], ["music", "Music", "music", ["echo", "piano"]], ["adventure", "Adventure", "rectangle-horizontal-play", ["maze", "treasure"]],
].map(s => s && { id: s[0], name: s[1], icon: s[2], games: s[3] || [] })

// Секции с нова игра или промоция: точка в акцентния цвят на плочката.
export const FRESH = ["dice", "board", "quiz", "target", "blocks", "party", "sport", "racing", "arcade", "roles", "music", "adventure"]
