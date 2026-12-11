"""Verified provider directory. Partner-only APIs stay disabled until approved credentials exist."""
PROVIDER_DIRECTORY = [
    {
        "id": "toluna",
        "name": "Toluna Integrated Panel",
        "kind": "partner_api",
        "status": "access_required",
        "capabilities": ["survey_inventory", "invite_links", "quota_data"],
        "official_docs": "https://docs.integratedpanel.toluna.com/general/integrationofferings.html",
        "note": "Официальная API-интеграция для партнёров; нужны договорённость с Toluna, доступ и учётные данные.",
    },
    {
        "id": "prolific",
        "name": "Prolific API",
        "kind": "researcher_api",
        "status": "not_suitable_for_finding_paid_surveys",
        "capabilities": ["create_studies", "manage_submissions", "manage_bonuses"],
        "official_docs": "https://www.prolific.com/api",
        "note": "API предназначен исследователям для управления собственными исследованиями, а не для поиска опросов участника.",
    },
]
