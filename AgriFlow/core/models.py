from django.db import models

class District(models.Model):
    name = models.CharField(max_length=100, unique=True)

    def __str__(self):
        return self.name

class Market(models.Model):
    STATUS_CHOICES = [
        ('Active', 'Active'),
        ('Inactive', 'Inactive'),
    ]
    name = models.CharField(max_length=100, unique=True)
    district = models.ForeignKey(District, on_delete=models.CASCADE, related_name='markets')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='Active')

    def __str__(self):
        return self.name

class Commodity(models.Model):
    CATEGORY_CHOICES = [
        ('Oilseeds', 'Oilseeds'),
        ('Spices', 'Spices'),
        ('Grains', 'Grains'),
        ('Others', 'Others'),
    ]
    name = models.CharField(max_length=100, unique=True)
    category = models.CharField(max_length=50, choices=CATEGORY_CHOICES, default='Others')

    def __str__(self):
        return self.name

class DailyTransaction(models.Model):
    date = models.DateField()
    market = models.ForeignKey(Market, on_delete=models.CASCADE, related_name='transactions')
    commodity = models.ForeignKey(Commodity, on_delete=models.CASCADE, related_name='transactions')
    arrival_quantity = models.DecimalField(max_digits=12, decimal_places=2, help_text="Quantity in Metric Tons (MT)")
    min_price = models.DecimalField(max_digits=10, decimal_places=2, help_text="Minimum Price in Rs./Quintal")
    max_price = models.DecimalField(max_digits=10, decimal_places=2, help_text="Maximum Price in Rs./Quintal")
    modal_price = models.DecimalField(max_digits=10, decimal_places=2, help_text="Modal Price in Rs./Quintal")

    class Meta:
        indexes = [
            models.Index(fields=['date']),
            models.Index(fields=['market', 'commodity']),
        ]
        unique_together = ('date', 'market', 'commodity')

    def __str__(self):
        return f"{self.date} - {self.market.name} - {self.commodity.name}"
