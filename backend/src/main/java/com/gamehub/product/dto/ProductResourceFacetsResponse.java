package com.gamehub.product.dto;

import java.util.List;

public record ProductResourceFacetsResponse(
        List<String> characters,
        List<String> weapons
) {}
