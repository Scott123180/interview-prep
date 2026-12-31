def calculate(formula):
    stack = []
    total, sign, num = 0, 1, 0
    for c in formula:
        if c.isdigit():
            num = num * 10 + int(c)
        elif c in "+-":
            total += sign * num
            num = 0
            sign = 1 if c == "+" else -1
        elif c == "(":
            stack.append((total, sign))
            total, sign = 0, 1
        elif c == ")":
            total += sign * num
            num = 0
            prev, s = stack.pop()
            total = prev + s * total
    return total + sign * num
