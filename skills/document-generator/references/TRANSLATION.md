# Turkish Localization Guidelines (TDD Documents)

Canonical protected technical terms, suffix harmony, and Turkish grammar rules live in [SHARED_TURKISH_TERMS.md](SHARED_TURKISH_TERMS.md).

## TDD-Specific Rules

1. **Preserve Pandoc / Confluence formatting:** Use `*` bullets only and always leave a blank line after standalone bold labels in Turkish documents as well as English documents.
2. **Keep section headings consistent with `assets/template-tr.md`:** Translate prose and business descriptions into formal Turkish (`siz` register, SOV structure) while keeping globally recognized technical terms in English.

## Example

### Bad
```
Birleştirme isteği gönderildi. Dağıtım boru hattı başlatıldı. Uç noktasına yeniden deneme eklendi.
```

### Good
```
Merge Request gönderildi. Deploy Pipeline başlatıldı. Endpoint'e Retry mekanizması eklendi.
```
