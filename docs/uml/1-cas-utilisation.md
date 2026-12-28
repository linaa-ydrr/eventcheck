# 1. Cas d'utilisation

Le cadre délimite le périmètre du MVP. Les acteurs sont à l'extérieur.

```mermaid
flowchart LR
    V(["Acteur : Visiteur"])
    P(["Acteur : Participant"])
    O(["Acteur : Organisateur"])
    W(["Acteur externe : Open-Meteo"])

    subgraph MVP["EventCheck (périmètre du MVP)"]
        UC1("Consulter les événements")
        UC2("Consulter la météo d'un événement")
        UC3("S'inscrire et se connecter")
        UC4("Réserver un billet")
        UC5("Afficher son billet et son QR code")
        UC6("Créer, modifier ou supprimer ses événements")
        UC7("Définir les catégories et leurs quotas")
        UC8("Consulter ses participants")
        UC9("Scanner un billet à l'entrée")
        UC10("Vérifier la signature HMAC")
        UC11("Saisir le code à la main")
    end

    V --- UC1
    V --- UC3
    P --- UC1
    P --- UC4
    P --- UC5
    O --- UC6
    O --- UC8
    O --- UC9
    UC2 -. "«extend» extérieur et sous 7 jours" .-> UC1
    UC6 -. "«include»" .-> UC7
    UC9 -. "«include»" .-> UC10
    UC11 -. "«extend» caméra indisponible" .-> UC9
    UC2 --- W
```

Un organisateur ne scanne et ne consulte que ses propres événements. Un participant ne voit que ses
propres billets.
