from typing import Annotated

from pydantic import AfterValidator, BaseModel, ConfigDict, EmailStr, Field, StringConstraints

from app.models.enums import UserRole


def _check_password(value: str) -> str:
    if not any(c.isalpha() for c in value) or not any(c.isdigit() for c in value):
        raise ValueError("Le mot de passe doit contenir au moins une lettre et un chiffre")
    return value


Email = Annotated[EmailStr, AfterValidator(str.lower)]
FullName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=120)]
StudentCard = Annotated[
    str, StringConstraints(strip_whitespace=True, pattern=r"^[A-Za-z0-9/-]{6,30}$")
]
Password = Annotated[str, Field(min_length=8, max_length=128), AfterValidator(_check_password)]


class RegisterRequest(BaseModel):
    email: Email
    full_name: FullName
    password: Password
    role: UserRole
    student_card_number: StudentCard | None = None


class LoginRequest(BaseModel):
    email: Email
    password: str = Field(min_length=1, max_length=128)


class ProfileUpdate(BaseModel):
    full_name: FullName | None = None
    student_card_number: StudentCard | None = None


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    full_name: str
    role: UserRole
    student_card_number: str | None


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut
