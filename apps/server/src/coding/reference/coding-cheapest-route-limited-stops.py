def cheapestRoute(cities, flights, source, destination, k):
    inf = float("inf")
    price = [inf] * cities
    price[source] = 0
    for _ in range(k + 1):
        nxt = price[:]
        for u, v, p in flights:
            if price[u] + p < nxt[v]:
                nxt[v] = price[u] + p
        price = nxt
    return price[destination] if price[destination] < inf else -1
