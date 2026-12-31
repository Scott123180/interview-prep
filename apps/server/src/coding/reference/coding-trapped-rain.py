def trappedRain(heights):
    i, j = 0, len(heights) - 1
    left = right = total = 0
    while i < j:
        if heights[i] < heights[j]:
            left = max(left, heights[i])
            total += left - heights[i]
            i += 1
        else:
            right = max(right, heights[j])
            total += right - heights[j]
            j -= 1
    return total
