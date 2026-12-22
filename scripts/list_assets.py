#!/usr/bin/env python3
import sys
import importlib

def dynamic_import(absolute_package_str, key):
    for amod in sys.modules:
        if amod.endswith(absolute_package_str):
            mpfb_mod = importlib.import_module(amod)
            if not hasattr(mpfb_mod, key):
                raise AttributeError(f"Module {amod} does not have attribute {key}")
            return getattr(mpfb_mod, key)
    raise ValueError(f"No module found with name ending in {absolute_package_str}")

AssetService = dynamic_import("mpfb.services.assetservice", "AssetService")

# List all skin assets
skins = AssetService.get_asset_list("skins", "mhmat")
print("=== SKINS DISPONIBLES ===")
for label, info in skins.items():
    print(f"  {label}: {info['full_path']}")

# List all hair assets
hair = AssetService.get_asset_list("hair", "mhclo")
print("\n=== HAIR DISPONIBLES ===")
for label, info in hair.items():
    print(f"  {label}: {info['full_path']}")

# List all clothes assets
clothes = AssetService.get_asset_list("clothes", "mhclo")
print("\n=== CLOTHES DISPONIBLES ===")
for label, info in clothes.items():
    print(f"  {label}: {info['full_path']}")

# List eyes
eyes = AssetService.get_asset_list("eyes", "mhclo")
print("\n=== EYES DISPONIBLES ===")
for label, info in eyes.items():
    print(f"  {label}: {info['full_path']}")

# List eyebrows
eyebrows = AssetService.get_asset_list("eyebrows", "mhclo")
print("\n=== EYEBROWS DISPONIBLES ===")
for label, info in eyebrows.items():
    print(f"  {label}: {info['full_path']}")

# List eyelashes
eyelashes = AssetService.get_asset_list("eyelashes", "mhclo")
print("\n=== EYELASHES DISPONIBLES ===")
for label, info in eyelashes.items():
    print(f"  {label}: {info['full_path']}")

# List teeth
teeth = AssetService.get_asset_list("teeth", "mhclo")
print("\n=== TEETH DISPONIBLES ===")
for label, info in teeth.items():
    print(f"  {label}: {info['full_path']}")

# List tongue
tongue = AssetService.get_asset_list("tongue", "mhclo")
print("\n=== TONGUE DISPONIBLES ===")
for label, info in tongue.items():
    print(f"  {label}: {info['full_path']}")