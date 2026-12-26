"""Laboratory calculations using canonical SI-compatible units."""

import math


def _positive(value, name):
    try:
        value = float(value)
    except (TypeError, ValueError):
        raise ValueError(f"{name} must be a valid number.")

    if not math.isfinite(value) or value <= 0:
        raise ValueError(f"{name} must be greater than zero.")

    return value


def molarity(mass_g, molecular_weight_g_mol, volume_l):
    mass_g = _positive(mass_g, "Mass")
    molecular_weight_g_mol = _positive(
        molecular_weight_g_mol, "Molar mass"
    )
    volume_l = _positive(volume_l, "Volume")

    return (mass_g / molecular_weight_g_mol) / volume_l


def dilution(stock_m, target_m, final_volume_l):
    stock_m = _positive(stock_m, "Stock concentration")
    target_m = _positive(target_m, "Target concentration")
    final_volume_l = _positive(final_volume_l, "Final volume")

    if target_m > stock_m:
        raise ValueError(
            "Target concentration cannot exceed stock concentration."
        )

    stock_volume = (target_m * final_volume_l) / stock_m

    return {
        "stock_volume_l": stock_volume,
        "diluent_volume_l": final_volume_l - stock_volume,
    }


def required_mass(target_m, molecular_weight_g_mol, volume_l):
    target_m = _positive(target_m, "Target concentration")
    molecular_weight_g_mol = _positive(
        molecular_weight_g_mol, "Molar mass"
    )
    volume_l = _positive(volume_l, "Volume")

    return target_m * molecular_weight_g_mol * volume_l


def solve_molarity(known, solve_for):
    """
    Solve a molarity problem using:
        C = n / V
        n = m / M

    Canonical units:
        concentration: mol/L
        amount: mol
        volume: L
        mass: g
        molar mass: g/mol
    """

    units = {
        "concentration": "mol/L",
        "amount": "mol",
        "volume": "L",
        "mass": "g",
        "molar_mass": "g/mol",
    }

    if solve_for not in units:
        raise ValueError("Choose a valid quantity to calculate.")

    if solve_for in known:
        raise ValueError(
            "The quantity you want to calculate is already provided."
        )

    values = {}

    for key, value in known.items():
        if key not in units:
            raise ValueError(f"Unknown quantity: {key}")

        values[key] = _positive(value, key.replace("_", " "))

    if len(values) < 2:
        raise ValueError(
            "Provide at least two known quantities."
        )

    def add(key, value):
        value = _positive(value, key.replace("_", " "))

        if key in values:
            old = values[key]
            if not math.isclose(
                old, value, rel_tol=1e-8, abs_tol=1e-12
            ):
                raise ValueError(
                    f"Your inputs are inconsistent: "
                    f"the supplied and calculated {key.replace('_', ' ')} "
                    f"do not agree."
                )
            return False

        values[key] = value
        return True

    # Repeatedly derive values from the two scientific relationships.
    for _ in range(6):
        changed = False

        if "mass" in values and "molar_mass" in values:
            changed |= add(
                "amount",
                values["mass"] / values["molar_mass"]
            )

        if "amount" in values and "molar_mass" in values:
            changed |= add(
                "mass",
                values["amount"] * values["molar_mass"]
            )

        if "mass" in values and "amount" in values:
            changed |= add(
                "molar_mass",
                values["mass"] / values["amount"]
            )

        if "amount" in values and "volume" in values:
            changed |= add(
                "concentration",
                values["amount"] / values["volume"]
            )

        if "concentration" in values and "volume" in values:
            changed |= add(
                "amount",
                values["concentration"] * values["volume"]
            )

        if "concentration" in values and "amount" in values:
            changed |= add(
                "volume",
                values["amount"] / values["concentration"]
            )

        if not changed:
            break

    if solve_for not in values:
        raise ValueError(
            "There is not enough information to calculate that quantity. "
            "Check the formula and provide another independent value."
        )

    return {
        "calculated_quantity": solve_for,
        "value": values[solve_for],
        "unit": units[solve_for],
        "known_and_derived_values": values,
    }
