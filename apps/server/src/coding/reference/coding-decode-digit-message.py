def decodeWays(message):
    prev, cur = 1, (1 if message[0] != "0" else 0)
    for i in range(1, len(message)):
        nxt = cur if message[i] != "0" else 0
        if 10 <= int(message[i - 1:i + 1]) <= 26:
            nxt += prev
        prev, cur = cur, nxt
    return cur
