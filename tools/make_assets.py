#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (820x460) do ARA 621:
a escrivaninha do autômato de relógio escrevendo o registro do robô,
com dados reais da demo. O GIF move a pena e gira as engrenagens."""
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
W, H = 820, 460
SERIF = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
SERIF_I = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Italic.ttf"
MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
MONO_B = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf"

LINHAS = [
    "✓ 1. visitar exemplo.local/relatorio",
    "✓ 2. extrair #total-vendas → R$ 12.480,00",
    "✓ 3. preencher resumo com {{total}}",
    "✓ 4. preencher senha ••••aqui (mascarada)",
    "✓ 5. clicar em Enviar relatório",
    "✓ 6. esperar 800 ms · 7. verificar total",
    "✓ 8. extrair status: Aguardando envio",
]


def fonte(caminho, tamanho):
    return ImageFont.truetype(caminho, tamanho)


def engrenagem(d, cx, cy, r, giro, cor):
    for k in range(8):
        a = giro + k * math.pi / 4
        x, y = cx + r * math.cos(a), cy + r * math.sin(a)
        d.ellipse([x - 7, y - 7, x + 7, y + 7], fill=cor)
    d.ellipse([cx - r + 4, cy - r + 4, cx + r - 4, cy + r - 4],
              outline=cor, width=8)
    d.ellipse([cx - 7, cy - 7, cx + 7, cy + 7], fill=cor)


def cena(fase=0.0):
    img = Image.new("RGB", (W, H), (76, 49, 25))
    d = ImageDraw.Draw(img)
    # tábuas da escrivaninha
    for x in range(0, W, 150):
        d.line([x, 0, x, H], fill=(58, 37, 18), width=3)
    d.rectangle([0, 0, W, 92], fill=(58, 37, 18))
    d.text((40, 20), "ARA 621 · RPA PESSOAL", font=fonte(SERIF, 32),
           fill=(243, 226, 188))
    d.text((42, 58), "robôs para as tarefas repetitivas do navegador",
           font=fonte(SERIF_I, 17), fill=(224, 200, 150))
    # engrenagens
    engrenagem(d, 726, 46, 30, fase * math.pi * 2, (201, 164, 92))
    engrenagem(d, 664, 34, 19, -fase * math.pi * 3, (169, 138, 82))
    # folha de papel pautada
    d.rounded_rectangle([316, 116, 788, 428], radius=8, fill=(250, 243, 223),
                        outline=(190, 168, 128), width=2)
    for y in range(176, 420, 30):
        d.line([348, y, 764, y], fill=(205, 188, 152), width=1)
    d.line([344, 116, 344, 428], fill=(198, 140, 128), width=2)
    d.text((360, 128), "Robô: Relatório semanal",
           font=fonte(SERIF, 19), fill=(61, 42, 22))
    d.text((360, 152), "simulação local · 8/8 ok · 3,90s · economia ~60,1s",
           font=fonte(MONO, 13), fill=(122, 92, 62))
    for i, linha in enumerate(LINHAS):
        d.text((360, 182 + i * 30), linha, font=fonte(MONO, 15),
               fill=(51, 65, 94))
    # carimbo
    d.rounded_rectangle([612, 124, 776, 152], radius=6,
                        outline=(163, 59, 46), width=3)
    d.text((694, 130), "SIMULAÇÃO LOCAL", font=fonte(MONO_B, 14),
           fill=(163, 59, 46), anchor="ma")
    # bilhete com variável
    d.rectangle([560, 392, 760, 446], fill=(255, 233, 168),
                outline=(210, 180, 110), width=2)
    d.text((574, 400), "{{total}}", font=fonte(MONO_B, 12), fill=(138, 90, 51))
    d.text((574, 418), "R$ 12.480,00", font=fonte(MONO_B, 17), fill=(61, 42, 22))
    # autômato
    cx = 168
    d.ellipse([cx - 52, 128, cx + 52, 232], fill=(232, 220, 192),
              outline=(138, 106, 69), width=4)
    d.rectangle([cx - 40, 104, cx + 40, 132], fill=(90, 70, 50))
    d.rectangle([cx - 24, 76, cx + 24, 108], fill=(109, 86, 56))
    d.ellipse([cx - 26, 162, cx - 14, 174], fill=(51, 48, 42))
    d.ellipse([cx + 14, 162, cx + 26, 174], fill=(51, 48, 42))
    d.arc([cx - 22, 178, cx + 22, 210], start=15, end=165,
          fill=(138, 90, 51), width=4)
    d.polygon([(cx - 58, 244), (cx + 58, 244), (cx + 74, 392), (cx - 74, 392)],
              fill=(76, 90, 107), outline=(44, 53, 64))
    for y in (282, 318, 354):
        d.ellipse([cx - 9, y - 9, cx + 9, y + 9], fill=(201, 164, 92))
    # braço com pena (oscila no GIF)
    balanco = math.sin(fase * math.pi * 4) * 16
    mao = (cx + 108 + balanco, 352)
    d.line([cx + 52, 262, mao[0], mao[1]], fill=(76, 90, 107), width=22)
    d.ellipse([mao[0] - 13, mao[1] - 13, mao[0] + 13, mao[1] + 13],
              fill=(232, 220, 192), outline=(138, 106, 69), width=3)
    ponta = (mao[0] + 34, mao[1] + 44)
    d.line([mao, ponta], fill=(243, 233, 210), width=6)
    d.polygon([ponta, (ponta[0] - 12, ponta[1] - 4), (ponta[0] - 2, ponta[1] - 16)],
              fill=(51, 65, 94))
    # tinteiro e base
    d.rectangle([cx - 120, 396, cx + 150, 412], fill=(109, 74, 44))
    d.rounded_rectangle([cx + 96, 362, cx + 132, 398], radius=5, fill=(34, 38, 44))
    d.ellipse([cx + 102, 358, cx + 126, 368], fill=(51, 65, 94))
    d.text((40, 428), "nenhuma navegação real · segredos mascarados · 127.0.0.1:6210",
           font=fonte(MONO, 13), fill=(217, 189, 138))
    return img


def main():
    assets = RAIZ / "assets"
    assets.mkdir(exist_ok=True)
    cena(0.0).save(assets / "print.png")
    quadros = [cena(i / 12) for i in range(12)]
    quadros[0].save(assets / "demo.gif", save_all=True,
                    append_images=quadros[1:], duration=140, loop=0)
    print("print.png e demo.gif gerados em", assets)


if __name__ == "__main__":
    main()
