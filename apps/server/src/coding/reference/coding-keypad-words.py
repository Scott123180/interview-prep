KEYS = {"2": "abc", "3": "def", "4": "ghi", "5": "jkl", "6": "mno", "7": "pqrs", "8": "tuv", "9": "wxyz"}

def keypadWords(digits):
    if not digits:
        return []
    out = [""]
    for d in digits:
        out = [p + ch for p in out for ch in KEYS[d]]
    return out
