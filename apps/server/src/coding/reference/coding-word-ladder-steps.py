from collections import deque

def ladderLength(first, goal, words):
    word_set = set(words)
    if first == goal:
        return 1
    if goal not in word_set:
        return 0
    queue = deque([(first, 1)])
    seen = {first}
    letters = "abcdefghijklmnopqrstuvwxyz"
    while queue:
        w, d = queue.popleft()
        for i in range(len(w)):
            for ch in letters:
                nxt = w[:i] + ch + w[i + 1:]
                if nxt == goal:
                    return d + 1
                if nxt in word_set and nxt not in seen:
                    seen.add(nxt)
                    queue.append((nxt, d + 1))
    return 0
