def twoTeams(people, rivals):
    adj = [[] for _ in range(people)]
    for a, b in rivals:
        adj[a].append(b)
        adj[b].append(a)
    team = [-1] * people
    for s in range(people):
        if team[s] != -1:
            continue
        team[s] = 0
        stack = [s]
        while stack:
            u = stack.pop()
            for v in adj[u]:
                if team[v] == -1:
                    team[v] = 1 - team[u]
                    stack.append(v)
                elif team[v] == team[u]:
                    return False
    return True
