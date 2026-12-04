import random


CATEGORY_ORDER = ["marco", "asientos", "iva", "cierre", "analisis"]
CATEGORY_LABELS = {
    "marco": "Marco PGC",
    "asientos": "Partida doble",
    "iva": "IVA y fiscalidad",
    "cierre": "Cierre y amortización",
    "analisis": "Análisis financiero",
}
DIFFICULTIES = ["Fácil", "Media", "Alta"]
GROUP_LABELS = {
    1: "Financiación básica",
    2: "Activo no corriente",
    3: "Existencias",
    4: "Acreedores y deudores",
    5: "Cuentas financieras",
    6: "Compras y gastos",
    7: "Ventas e ingresos",
}


def money(value) -> str:
    return f"{round(value):,}".replace(",", ".") + " €"


def decimal(value, places=2) -> str:
    return f"{value:.{places}f}".replace(".", ",")


def build_question(rng, category, difficulty, prompt, correct, distractors, explanation):
    options = [correct]
    for candidate in distractors:
        if candidate not in options:
            options.append(candidate)
    while len(options) < 4:
        options.append(f"Opción {len(options) + 1}")
    rng.shuffle(options)
    return {
        "cat": category,
        "diff": difficulty,
        "q": prompt,
        "options": options,
        "answer": options.index(correct),
        "explain": explanation,
    }


def amount_options(correct, distractors):
    values = [round(correct)]
    for candidate in distractors:
        candidate = round(candidate)
        if candidate not in values:
            values.append(candidate)
    while len(values) < 4:
        values.append(values[0] + len(values) * 10)
    return [money(value) for value in values[:4]]


def text_options(correct, distractors):
    values = [correct]
    for candidate in distractors:
        if candidate not in values:
            values.append(candidate)
    while len(values) < 4:
        values.append(f"Opción {len(values) + 1}")
    return values[:4]


def balance_equation(rng):
    patrimonio = rng.randrange(50000, 150001, 5000)
    pasivo = rng.randrange(30000, 120001, 5000)
    activo = patrimonio + pasivo
    return build_question(
        rng, "marco", "Fácil",
        f"Una empresa tiene un patrimonio neto de {money(patrimonio)} y un pasivo de {money(pasivo)}. "
        "¿Cuál es el total de su activo?",
        money(activo),
        amount_options(activo, [patrimonio, pasivo, activo + 10000]),
        f"Activo = Patrimonio Neto + Pasivo = {money(patrimonio)} + {money(pasivo)} = {money(activo)}.",
    )


def pgc_group(rng):
    accounts = [
        ("100 Capital social", 1),
        ("217 Equipos para procesos de información", 2),
        ("300 Mercaderías", 3),
        ("430 Clientes", 4),
        ("570 Caja", 5),
        ("600 Compras de mercaderías", 6),
        ("700 Ventas de mercaderías", 7),
    ]
    name, group = rng.choice(accounts)
    return build_question(
        rng, "marco", "Fácil",
        f"¿A qué grupo del PGC pertenece la cuenta {name}?",
        f"Grupo {group}",
        text_options(
            f"Grupo {group}",
            [f"Grupo {other}" for other in [1, 2, 3, 4, 5, 6, 7] if other != group][:3],
        ),
        f"La cuenta {name} pertenece al grupo {group}, {GROUP_LABELS[group]}.",
    )


def devengo(rng):
    return build_question(
        rng, "marco", "Fácil",
        "Según el principio de devengo, ¿cuándo debe registrarse un ingreso?",
        "Cuando se produce el hecho económico que lo genera, aunque no se haya cobrado",
        text_options(
            "Cuando se produce el hecho económico que lo genera, aunque no se haya cobrado",
            [
                "Cuando se cobra efectivamente",
                "Solo al cierre del ejercicio",
                "Cuando se presenta el modelo 303",
            ],
        ),
        "El devengo atiende al momento en que nace el derecho o la obligación, no al cobro o pago.",
    )


def annual_accounts(rng):
    return build_question(
        rng, "marco", "Media",
        "¿Cuál de estos documentos NO forma parte de las cuentas anuales?",
        "Libro diario",
        text_options("Libro diario", ["Balance de situación", "Memoria", "Cuenta de pérdidas y ganancias"]),
        "Con carácter general, las cuentas anuales incluyen balance, pérdidas y ganancias, "
        "estado de cambios en el patrimonio neto, estado de flujos de efectivo y memoria. "
        "El libro diario es un libro contable.",
    )


def purchase_vat(rng):
    base = rng.randrange(600, 2401, 50)
    iva = round(base * 0.21)
    total = base + iva
    return build_question(
        rng, "asientos", "Media",
        f"Compra mercaderías a crédito por {money(base)} más IVA general del 21%. "
        "¿Cuál es el importe total de la deuda con Proveedores?",
        money(total),
        amount_options(total, [base, iva, total + 150]),
        f"IVA soportado = {money(base)} × 21% = {money(iva)}. "
        f"Deuda total = {money(base)} + {money(iva)} = {money(total)}. "
        "El asiento carga 600 y 472 y abona 400.",
    )


def sale_vat(rng):
    base = rng.randrange(800, 3201, 100)
    iva = round(base * 0.21)
    total = base + iva
    return build_question(
        rng, "asientos", "Media",
        f"Vende mercaderías a crédito por {money(base)} más IVA del 21%. "
        "¿Cuánto debe cobrar al cliente?",
        money(total),
        amount_options(total, [base, iva, total - 100]),
        f"El cliente debe la base más el IVA repercutido: "
        f"{money(base)} + {money(iva)} = {money(total)}.",
    )


def collect_client(rng):
    base = rng.randrange(800, 2401, 100)
    iva = round(base * 0.21)
    total = base + iva
    correct = "Debe 572 Banco / Haber 430 Clientes"
    return build_question(
        rng, "asientos", "Fácil",
        f"Cobra por banco {money(total)} de un cliente. ¿Cuál es el asiento?",
        correct,
        text_options(correct, [
            "Debe 430 Clientes / Haber 572 Banco",
            "Debe 570 Caja / Haber 700 Ventas",
            "Debe 572 Banco / Haber 400 Proveedores",
        ]),
        "Entra dinero en el banco (debe 572) y se cancela el derecho de cobro frente al cliente (haber 430).",
    )


def buy_equipment(rng):
    cost = rng.randrange(1200, 3200, 100)
    iva = round(cost * 0.21)
    total = cost + iva
    return build_question(
        rng, "asientos", "Media",
        f"Compra un ordenador por {money(cost)} más {money(iva)} de IVA, pagado por banco. "
        "¿Cuál es el importe total que sale del banco?",
        money(total),
        amount_options(total, [cost, iva, cost - iva]),
        f"El pago incluye el equipo y el IVA soportado: {money(cost)} + {money(iva)} = {money(total)}. "
        "Se carga 217 y 472 y se abona 572.",
    )


def vat_liquidation(rng):
    repercutido = rng.randrange(4000, 9001, 100)
    soportado = rng.randrange(1000, repercutido - 400, 100)
    result = repercutido - soportado
    return build_question(
        rng, "iva", "Media",
        f"En el trimestre, el IVA repercutido es {money(repercutido)} y el IVA soportado deducible es "
        f"{money(soportado)}. ¿Cuál es el resultado de la liquidación?",
        money(result),
        amount_options(result, [repercutido + soportado, repercutido, soportado]),
        f"Se resta el IVA soportado del repercutido: {money(repercutido)} − {money(soportado)} = "
        f"{money(result)} a ingresar.",
    )


def vat_rate(rng):
    return build_question(
        rng, "iva", "Fácil",
        "¿Cuál es el tipo general del IVA en España?",
        "21%",
        text_options("21%", ["4%", "10%", "25%"]),
        "El tipo general es el 21%. Existen tipos reducidos del 10% y 4%, además de operaciones exentas.",
    )


def vat_model(rng):
    return build_question(
        rng, "iva", "Fácil",
        "¿Qué modelo se presenta para la autoliquidación trimestral del IVA?",
        "Modelo 303",
        text_options("Modelo 303", ["Modelo 111", "Modelo 130", "Modelo 200"]),
        "El modelo 303 es la autoliquidación periódica de IVA. El 111 recoge retenciones del trabajo, "
        "el 130 el pago fraccionado de IRPF y el 200 el Impuesto sobre Sociedades.",
    )


def vat_exempt(rng):
    return build_question(
        rng, "iva", "Media",
        "¿Cuál de estas operaciones suele estar exenta de IVA?",
        "Servicios médicos",
        text_options("Servicios médicos", ["Venta de ordenadores", "Asesoría fiscal", "Servicio de restaurante"]),
        "Los servicios médicos, sanitarios, educativos, financieros o de seguros suelen estar exentos "
        "en los términos de la ley del IVA. La asesoría y la hostelería tributan.",
    )


def amortization(rng):
    years = rng.choice([4, 5, 8, 10])
    annual = rng.randrange(1200, 3001, 100)
    cost = annual * years
    return build_question(
        rng, "cierre", "Media",
        f"Un equipo adquirido por {money(cost)} se amortiza linealmente en {years} años sin valor residual. "
        "¿Cuál es la cuota anual de amortización?",
        money(annual),
        amount_options(annual, [annual * 2, round(annual / 2), cost]),
        f"Amortización lineal = (valor de adquisición − valor residual) / vida útil = "
        f"{money(cost)} / {years} = {money(annual)} al año.",
    )


def result_before_tax(rng):
    income = rng.randrange(80000, 200001, 5000)
    expenses = rng.randrange(50000, income - 9000, 5000)
    result = income - expenses
    return build_question(
        rng, "cierre", "Fácil",
        f"Una empresa obtiene unos ingresos de {money(income)} y unos gastos de {money(expenses)}. "
        "¿Cuál es su resultado antes de impuestos?",
        money(result),
        amount_options(result, [income + expenses, expenses, result + 10000]),
        f"Resultado = ingresos − gastos = {money(income)} − {money(expenses)} = {money(result)} de beneficio.",
    )


def closing_account(rng):
    return build_question(
        rng, "cierre", "Media",
        "¿A qué cuenta se trasladan los ingresos y gastos al regularizar el ejercicio?",
        "129 Resultado del ejercicio",
        text_options("129 Resultado del ejercicio", ["100 Capital social", "113 Reservas voluntarias", "570 Caja"]),
        "La cuenta 129 recoge el resultado del ejercicio. Los grupos 6 y 7 se saldan contra ella "
        "en el asiento de regularización.",
    )


def accumulated_depreciation(rng):
    return build_question(
        rng, "cierre", "Media",
        "La amortización acumulada del inmovilizado material (cuenta 281) es...",
        "Una cuenta compensadora del activo con saldo acreedor",
        text_options(
            "Una cuenta compensadora del activo con saldo acreedor",
            ["Una cuenta de gasto", "Una cuenta de pasivo corriente", "Una cuenta de patrimonio neto"],
        ),
        "La 281 aparece en el activo con signo negativo: reduce el valor contable del inmovilizado. "
        "Su saldo es acreedor.",
    )


def working_capital(rng):
    current_assets = rng.randrange(50000, 150001, 5000)
    current_liabilities = rng.randrange(30000, 170001, 5000)
    fund = current_assets - current_liabilities
    return build_question(
        rng, "analisis", "Media",
        f"El activo corriente es {money(current_assets)} y el pasivo corriente es {money(current_liabilities)}. "
        "¿Cuál es el fondo de maniobra?",
        money(fund),
        amount_options(fund, [current_assets + current_liabilities, current_assets, current_liabilities]),
        f"Fondo de maniobra = activo corriente − pasivo corriente = "
        f"{money(current_assets)} − {money(current_liabilities)} = {money(fund)}.",
    )


def liquidity_ratio(rng):
    liabilities = rng.randrange(20000, 80001, 5000)
    target = rng.choice([0.8, 1.2, 1.5, 1.8, 2.0])
    assets = round((liabilities * target) / 1000) * 1000
    ratio = assets / liabilities
    return build_question(
        rng, "analisis", "Media",
        f"Una empresa tiene un activo corriente de {money(assets)} y un pasivo corriente de "
        f"{money(liabilities)}. ¿Cuál es su ratio de liquidez corriente?",
        decimal(ratio, 2),
        text_options(
            decimal(ratio, 2),
            [
                decimal(ratio + 0.3, 2),
                decimal(max(0.2, ratio - 0.3), 2),
                decimal(ratio + 0.8, 2),
            ],
        ),
        f"Ratio de liquidez = activo corriente / pasivo corriente = "
        f"{money(assets)} / {money(liabilities)} = {decimal(ratio, 2)}.",
    )


def debt_ratio(rng):
    assets = rng.randrange(100000, 500001, 10000)
    target = rng.choice([0.35, 0.45, 0.55, 0.65])
    liabilities = round((assets * target) / 1000) * 1000
    ratio = (liabilities / assets) * 100
    return build_question(
        rng, "analisis", "Alta",
        f"El pasivo de una empresa asciende a {money(liabilities)} y su activo total a {money(assets)}. "
        "¿Cuál es su ratio de endeudamiento?",
        decimal(ratio, 1) + "%",
        text_options(
            decimal(ratio, 1) + "%",
            [
                decimal(ratio + 10, 1) + "%",
                decimal(max(1, ratio - 10), 1) + "%",
                decimal(100 - ratio, 1) + "%",
            ],
        ),
        f"Ratio de endeudamiento = pasivo / activo total = "
        f"{money(liabilities)} / {money(assets)} = {decimal(ratio, 1)}%.",
    )


def current_asset(rng):
    return build_question(
        rng, "analisis", "Fácil",
        "¿Cuál de estos elementos forma parte del activo no corriente?",
        "Maquinaria",
        text_options("Maquinaria", ["Clientes", "Existencias", "Caja"]),
        "La maquinaria es inmovilizado material y pertenece al activo no corriente. "
        "Clientes, existencias y caja son activos corrientes.",
    )


GENERATORS = {
    "marco": [balance_equation, pgc_group, devengo, annual_accounts],
    "asientos": [purchase_vat, sale_vat, collect_client, buy_equipment],
    "iva": [vat_liquidation, vat_rate, vat_model, vat_exempt],
    "cierre": [amortization, result_before_tax, closing_account, accumulated_depreciation],
    "analisis": [working_capital, liquidity_ratio, debt_ratio, current_asset],
}


def generate_questions(seed, count=10):
    rng = random.Random(seed)
    buckets = {category: list(functions) for category, functions in GENERATORS.items()}
    for functions in buckets.values():
        rng.shuffle(functions)

    selected = []
    while len(selected) < count:
        added = False
        for category in CATEGORY_ORDER:
            if len(selected) >= count:
                break
            if buckets[category]:
                selected.append(buckets[category].pop()(rng))
                added = True
        if not added:
            break

    rng.shuffle(selected)
    for index, question in enumerate(selected):
        question["id"] = f"{seed}-{index + 1}"
    return selected
