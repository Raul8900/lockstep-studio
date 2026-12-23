from _bubble import *
START, END = 20.0, 21.0
def build(S):
    storms(S); S.camera([(0, dict(eye=(0,-5,0), to=(0,0,0)))])
