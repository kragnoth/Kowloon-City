import glob
fs=sorted(f for f in glob.glob('../art/gemini/*') if f.lower().endswith(('png','jpg','jpeg','webp')))
