def powerMod(base, exponent, modulus):
    result = 1 % modulus
    b = base % modulus
    e = exponent
    while e:
        if e & 1:
            result = result * b % modulus
        b = b * b % modulus
        e >>= 1
    return result
