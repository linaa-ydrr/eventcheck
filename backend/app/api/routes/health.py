from fastapi import APIRouter

router = APIRouter(tags=["Santé"])


@router.get("/health", summary="Vérifier que l'API est réveillée (sans toucher à la base)")
def health() -> dict[str, str]:
    return {"status": "ok"}
