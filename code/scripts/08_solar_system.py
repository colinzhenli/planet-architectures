"""Step 8: classify the Solar System, the one system we know completely.

Run from the code folder:  python scripts/08_solar_system.py

The guideline (section 5.3) says the answer must be S S S S L L L L, tags
T T T T G G N N, class O. The second half hides planets the way a survey
would and shows how the label of the same system changes (section 9.1).
"""
from utils import classify_utils, data_utils


def main():
    config = data_utils.load_config()
    solar = data_utils.load_solar_system()
    print(solar[["name", "a_au", "period_days", "radius_rearth", "mass_mearth"]].round(3).to_string(index=False))
    print()

    full = classify_utils.classify_known_planets(solar, config)
    for key, value in full.items():
        print("%-16s %s" % (key, value))
    print("Expected:        S S S S L L L L and class O in both branches; radius tags T T T T G G N N")

    # Two simple observation windows (illustrations, not real surveys).
    windows = {
        "period below 400 days": solar[solar["period_days"] < 400],
        "mass above 50 Earth masses and period below 40 years":
            solar[(solar["mass_mearth"] > 50) & (solar["period_years"] < 40)],
    }
    print("\nWhat a restricted observation would leave:")
    for description, seen in windows.items():
        result = classify_utils.classify_known_planets(seen, config)
        print("  %s" % description)
        print("    planets seen : %s" % ", ".join(seen["name"]))
        print("    radius branch: %s  ->  class %s" % (result["radius_sequence"], result["radius_class"]))
        print("    mass branch  : %s  ->  class %s   (tags %s)"
              % (result["mass_sequence"], result["mass_class"], result["mass_tags"]))


if __name__ == "__main__":
    main()
