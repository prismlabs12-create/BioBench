"""Laboratory calculations using explicit SI-compatible units."""


def molarity(mass_g, molecular_weight_g_mol, volume_l):
    if mass_g <= 0 or molecular_weight_g_mol <= 0 or volume_l <= 0:
        raise ValueError("All inputs must be greater than zero.")

    moles = mass_g / molecular_weight_g_mol
    return moles / volume_l


def dilution(stock_m, target_m, final_volume_l):
    if stock_m <= 0 or target_m <= 0 or final_volume_l <= 0:
        raise ValueError("All inputs must be greater than zero.")

    if target_m > stock_m:
        raise ValueError("Target concentration exceeds stock concentration.")

    stock_volume = (target_m * final_volume_l) / stock_m

    return {
        "stock_volume_l": stock_volume,
        "diluent_volume_l": final_volume_l - stock_volume,
    }


def required_mass(target_m, molecular_weight_g_mol, volume_l):
    if target_m <= 0 or molecular_weight_g_mol <= 0 or volume_l <= 0:
        raise ValueError("All inputs must be greater than zero.")

    return target_m * molecular_weight_g_mol * volume_l
