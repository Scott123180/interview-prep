from collections import Counter

def leastTime(jobs, cooldown):
    count = Counter(jobs).values()
    top = max(count)
    ties = sum(1 for c in count if c == top)
    return max(len(jobs), (top - 1) * (cooldown + 1) + ties)
