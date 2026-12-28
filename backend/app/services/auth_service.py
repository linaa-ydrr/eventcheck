from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)
from app.domain.errors import AuthenticationError, ConflictError
from app.models import User, UserRole
from app.repositories.users import UserRepository
from app.schemas.auth import LoginRequest, ProfileUpdate, RegisterRequest


class AuthService:
    def __init__(self, db: Session, settings: Settings):
        self.db = db
        self.settings = settings
        self.users = UserRepository(db)

    def register(self, data: RegisterRequest) -> User:
        is_participant = data.role is UserRole.PARTICIPANT
        user = User(
            email=data.email,
            full_name=data.full_name,
            password_hash=hash_password(data.password),
            role=data.role,
            student_card_number=data.student_card_number if is_participant else None,
        )
        try:
            self.users.add(user)
            self.db.commit()
        except IntegrityError as error:
            self.db.rollback()
            raise ConflictError(
                "Un compte existe déjà avec cette adresse e-mail.", "EMAIL_DEJA_UTILISE"
            ) from error
        return user

    def login(self, data: LoginRequest) -> User:
        user = self.users.get_by_email(data.email)
        if not verify_password(data.password, user.password_hash if user else None):
            raise AuthenticationError("E-mail ou mot de passe incorrect.", "IDENTIFIANTS_INVALIDES")
        return user

    def issue_token(self, user: User) -> str:
        return create_access_token(
            user.id, self.settings.jwt_secret, self.settings.jwt_expire_minutes
        )

    def authenticate(self, token: str) -> User:
        user_id = decode_access_token(token, self.settings.jwt_secret)
        user = self.users.get(user_id) if user_id is not None else None
        if user is None:
            raise AuthenticationError("Votre session a expiré. Reconnectez-vous.")
        return user

    def update_profile(self, user: User, data: ProfileUpdate) -> User:
        changes = data.model_dump(exclude_unset=True)
        if changes.get("full_name"):
            user.full_name = changes["full_name"]
        if "student_card_number" in changes and not user.is_organizer:
            user.student_card_number = changes["student_card_number"]
        self.db.commit()
        return user
