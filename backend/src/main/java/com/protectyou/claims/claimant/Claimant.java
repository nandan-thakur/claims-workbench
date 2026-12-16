package com.protectyou.claims.claimant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "claimants")
public class Claimant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "full_name", length = 120, nullable = false)
    private String fullName;

    @Column(name = "email", length = 160, nullable = false)
    private String email;

    @Column(name = "phone", length = 40)
    private String phone;

    @Column(name = "preferred_contact", length = 24, nullable = false)
    private String preferredContact = "EMAIL";

    protected Claimant() {
    }

    public Claimant(String fullName, String email, String phone, String preferredContact) {
        this.fullName = fullName;
        this.email = email;
        this.phone = phone;
        this.preferredContact = preferredContact != null ? preferredContact : "EMAIL";
    }

    public Long getId() {
        return id;
    }

    public String getFullName() {
        return fullName;
    }

    public String getEmail() {
        return email;
    }

    public String getPhone() {
        return phone;
    }

    public String getPreferredContact() {
        return preferredContact;
    }
}
