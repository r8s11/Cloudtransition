"""Server-owned Motion Director catalogue.

Templates map to the Salsa Segura Remotion compositions; cities are the dated
entries that have dedicated pages; assets are the approved brand files. The
dashboard owns this data — a request can only name an id from here, never a
path, and template rules decide which cities, assets and durations are valid.
"""

from __future__ import annotations

# Duration is the template's allowable timing in seconds, inclusive. The values
# follow the nominal composition lengths in the motion-system README.
TEMPLATES: dict[str, dict] = {
    "brand-film": {
        "label": "Brand film",
        "composition": "BrandFilm",
        "duration": (30, 40),
        "cities": (),
        "assets": ("mark-red", "wordmark", "app-interface"),
        "required_assets": (),
    },
    "brand-intro": {
        "label": "Brand introduction",
        "composition": "BrandIntro",
        "duration": (28, 32),
        "cities": (),
        "assets": ("mark-red", "wordmark"),
        "required_assets": (),
    },
    "product-demo": {
        "label": "Product demo",
        "composition": "FindYourNight",
        "duration": (30, 40),
        "cities": (),
        "assets": ("app-interface", "mark-white"),
        "required_assets": (),
    },
    "city-intro": {
        "label": "City introduction",
        "composition": None,  # chosen from the city entry
        "duration": (15, 22),
        "cities": ("nyc", "boston"),
        "assets": ("city-hero", "mark-white"),
        "required_assets": (),
    },
    "logo-signature": {
        "label": "Logo signature",
        "composition": "LogoSignature",
        "duration": (5, 8),
        "cities": (),
        "assets": ("mark-red", "wordmark"),
        "required_assets": ("mark-red",),
    },
}

# Dated city entries. `since` is the first date the entry is valid; an open
# entry has `until` None. Only NYC and Boston have dedicated event pages.
CITIES: dict[str, dict] = {
    "nyc": {"label": "New York City", "since": "2026-12-04", "until": None, "composition": "CityNYC"},
    "boston": {"label": "Boston", "since": "2026-12-04", "until": None, "composition": "CityBoston"},
}

ASSETS: dict[str, dict] = {
    "mark-red": {"label": "Published red mark", "path": "work/Salsa/src/assets/brand/mark-brand.png"},
    "mark-white": {"label": "Published white mark", "path": "work/Salsa/src/assets/brand/mark-white.png"},
    "wordmark": {"label": "Salsa Segura wordmark", "path": "work/SSwork/logo/png"},
    "app-interface": {"label": "App interface capture", "path": "work/Salsa"},
    "city-hero": {"label": "City hero still", "path": "video/motion-system/stills"},
}


def resolve(values: dict) -> tuple[dict, dict[str, str]]:
    """Resolve template, city, dates, duration and assets; return (resolved, errors)."""
    errors: dict[str, str] = {}
    template_id = values["template"]
    template = TEMPLATES.get(template_id)
    if template is None:
        return {}, {"template": "Unknown template"}

    city_id = values.get("city")
    city = CITIES.get(city_id) if city_id else None
    if city_id and city is None:
        errors["city"] = "Unknown city"
    elif city_id and city_id not in template["cities"]:
        errors["city"] = f"{template['label']} does not accept a city"
    elif not city_id and template["cities"]:
        errors["city"] = f"{template['label']} requires a city: {', '.join(template['cities'])}"

    start, end = values.get("start_date"), values.get("end_date")
    if city and start and start < city["since"]:
        errors["start_date"] = f"{city['label']} is available from {city['since']}"
    if city and end and city["until"] and end > city["until"]:
        errors["end_date"] = f"{city['label']} is available until {city['until']}"

    low, high = template["duration"]
    duration = values.get("duration")
    if isinstance(duration, int) and not low <= duration <= high:
        errors["duration"] = f"{template['label']} duration must be between {low} and {high} seconds"

    assets = values.get("assets") or []
    for asset in assets:
        if asset not in ASSETS:
            errors["assets"] = f"Unknown asset: {asset}"
        elif asset not in template["assets"]:
            errors["assets"] = f"{asset} is not approved for {template['label']}"
    for asset in template["required_assets"]:
        if asset not in assets:
            errors["assets"] = f"{template['label']} requires the {asset} asset"

    composition = template["composition"] or (city or {}).get("composition")
    resolved = {
        "template": template_id,
        "template_label": template["label"],
        "composition": composition,
        "city": city_id,
        "city_label": (city or {}).get("label"),
        "assets": assets,
    }
    return resolved, errors