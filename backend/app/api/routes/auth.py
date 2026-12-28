from fastapi import APIRouter, status

from app.api.deps import AuthServiceDep, CurrentUser
from app.schemas.auth import LoginRequest, ProfileUpdate, RegisterRequest, TokenOut, UserOut

router = APIRouter(prefix="/auth", tags=["Authentification"])


@router.post("/register", status_code=status.HTTP_201_CREATED, summary="Créer un compte")
def register(data: RegisterRequest, auth: AuthServiceDep) -> TokenOut:
    user = auth.register(data)
    return TokenOut(access_token=auth.issue_token(user), user=UserOut.model_validate(user))


@router.post("/login", summary="Se connecter")
def login(data: LoginRequest, auth: AuthServiceDep) -> TokenOut:
    user = auth.login(data)
    return TokenOut(access_token=auth.issue_token(user), user=UserOut.model_validate(user))


@router.get("/me", summary="Lire son profil")
def read_me(user: CurrentUser) -> UserOut:
    return UserOut.model_validate(user)


@router.patch("/me", summary="Modifier son profil")
def update_me(data: ProfileUpdate, user: CurrentUser, auth: AuthServiceDep) -> UserOut:
    return UserOut.model_validate(auth.update_profile(user, data))
