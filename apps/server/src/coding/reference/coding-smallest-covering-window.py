from collections import Counter

def coveringWindow(text, needed):
    need = Counter(needed)
    missing = len(needed)
    left = 0
    best = (float("inf"), 0, 0)
    for r, c in enumerate(text):
        if need[c] > 0:
            missing -= 1
        need[c] -= 1
        while missing == 0:
            if r - left + 1 < best[0]:
                best = (r - left + 1, left, r + 1)
            need[text[left]] += 1
            if need[text[left]] > 0:
                missing += 1
            left += 1
    return "" if best[0] == float("inf") else text[best[1]:best[2]]
