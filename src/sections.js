// Начална матрица 4×4: ред = носител, колона = проявление, и двете в реда Алеа, Агон, Илинкс, Мимикрия.
// Залогът е операция, а не клетка: Алеа → Илинкс е Spinner (Twister, колело с предизвикателства).
export const SECTIONS = [
  ["dice", "Dice", "dices", ["backgammon", "yacht", "pig"]], ["cards", "Cards", "spade", ["solitaire", "plo", "freecell"]], ["spinner", "Spinner", "circle-arrow-out-up-right"], ["board", "Board", "map-pinned", ["ludo", "fourinrow", "snakesladders"]],
  ["quiz", "Quiz", "lightbulb", ["trivia", "capitals", "mathsprint"]], ["logic", "Logic", "circle-dot", ["puzzles", "go", "tictactoe"]], ["target", "Target", "crosshair", ["aim", "whack", "darts"]], ["blocks", "Blocks", "toy-brick", ["blockpuzzle", "2048", "falling"]],
  ["party", "Party", "balloon", ["charades", "sketch", "hotpotato"]], ["sport", "Sport", "volleyball", ["pong", "penalty", "hoops"]], ["racing", "Racing", "rocket", ["racer", "dragrace", "slotracer"]], ["arcade", "Arcade", "joystick", ["snake", "bricks", "meteors"]],
  ["roles", "Roles", "drama", ["werewolf", "oddone", "whoami"]], ["pieces", "Pieces", "chess-king", ["chess", "chesspuzzles", "checkers"]], ["music", "Music", "music", ["echo", "piano", "drums"]], ["adventure", "Adventure", "rectangle-horizontal-play", ["maze", "treasure", "dungeon"]],
].map(s => s && { id: s[0], name: s[1], icon: s[2], games: s[3] || [] })

// Секции с нова игра или промоция: точка в акцентния цвят на плочката.
export const FRESH = ["dice", "cards", "board", "quiz", "target", "blocks", "party", "sport", "racing", "arcade", "roles", "pieces", "music", "adventure"]
