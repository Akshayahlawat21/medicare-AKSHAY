# MediCare Entity-Relationship Diagram

```mermaid
erDiagram
    users ||--o| doctors : "has doctor profile"
    users ||--o| patients : "has patient profile"
    patients ||--o{ appointments : "books"
    doctors ||--o{ appointments : "consults"
    appointments ||--o| prescriptions : "generates"
    prescriptions ||--|{ prescription_items : "contains"
    medicines ||--o{ prescription_items : "prescribed in"
    patients ||--o{ orders : "places"
    prescriptions ||--o{ orders : "linked to"
    orders ||--|{ order_items : "contains"
    medicines ||--o{ order_items : "ordered in"
    patients ||--o{ lab_bookings : "books"
    lab_tests ||--o{ lab_bookings : "scheduled as"
    doctors ||--o{ lab_bookings : "orders"
    doctors ||--o{ reviews : "receives"
    patients ||--o{ reviews : "writes"
    appointments ||--o| reviews : "reviewed via"
```
