// Начална матрица 4×4: ред = носител, колона = проявление, и двете в реда Алеа, Агон, Илинкс, Мимикрия.
// Залогът е операция, а не клетка: Алеа → Илинкс е Spinner (Twister, колело с предизвикателства).
export const SECTIONS = [
  ["dice", "Dice", "dices", ["backgammon"]], ["cards", "Cards", "spade", ["solitaire"]], ["spinner", "Spinner", "circle-arrow-out-up-right"], ["board", "Board games", "map-pinned"],
  ["quiz", "Quiz", "lightbulb"], ["stones", "Stones", "circle-dot", ["go", "tictactoe"]], ["aim", "Aim", "target"], ["blocks", "Blocks", "toy-brick"],
  ["balloon", "Balloon", "balloon"], ["ball", "Ball", "volleyball"], ["racing", "Racing", "rocket"], ["arcade", "Arcade", "joystick"],
  ["roles", "Roles", "drama"], ["pieces", "Pieces", "chess-bishop", ["chess"]], ["music", "Music", "music"], ["adventure", "Adventure", "rectangle-horizontal-play"],
].map(s => s && { id: s[0], name: s[1], icon: s[2], games: s[3] || [] })
