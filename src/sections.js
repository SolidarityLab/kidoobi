// Начална матрица 4×4: ред = носител, колона = проявление, и двете в реда Алеа, Агон, Илинкс, Мимикрия.
// Залогът е операция, а не клетка: Алеа → Илинкс е Spinner (Twister, колело с предизвикателства).
export const SECTIONS = [
  ["dice", "Dice", "dices", ["backgammon", "yacht", "pig", "shipcaptain"]], ["cards", "Cards", "spade", ["solitaire", "plo", "plodojo", "freecell", "crazyeights"]], ["spinner", "Spinner", "circle-arrow-out-up-right"], ["board", "Board", "map-pinned", ["ludo", "fourinrow", "snakesladders", "reversi"]],
  ["quiz", "Quiz", "lightbulb", ["trivia", "capitals", "mathsprint", "anagrams"]], ["logic", "Logic", "circle-dot", ["puzzles", "go", "tictactoe", "codebreaker"]], ["target", "Target", "crosshair", ["aim", "whack", "darts", "balloons"]], ["blocks", "Blocks", "toy-brick", ["blockpuzzle", "2048", "falling", "stack"]],
  ["party", "Party", "balloon", ["charades", "sketch", "hotpotato", "reaction"]], ["sport", "Sport", "volleyball", ["pong", "penalty", "hoops", "minigolf"]], ["racing", "Racing", "rocket", ["racer", "dragrace", "slotracer", "highway"]], ["arcade", "Arcade", "joystick", ["snake", "bricks", "meteors", "runner"]],
  ["roles", "Roles", "drama", ["werewolf", "oddone", "whoami", "storydice"]], ["pieces", "Pieces", "chess-king", ["chess", "chesspuzzles", "checkers", "pegs"]], ["music", "Music", "music", ["echo", "piano", "drums", "eartrainer"]], ["adventure", "Adventure", "rectangle-horizontal-play", ["maze", "treasure", "dungeon", "lighthouse"]],
].map(s => s && { id: s[0], name: s[1], icon: s[2], games: s[3] || [] })

// Секции с нова игра или промоция: точка в акцентния цвят на плочката.
export const FRESH = ["dice", "cards", "board", "quiz", "logic", "target", "blocks", "party", "sport", "racing", "arcade", "roles", "pieces", "music", "adventure"]
